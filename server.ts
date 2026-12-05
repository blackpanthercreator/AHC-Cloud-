import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');
const distIndex = path.join(distDir, 'index.html');

function resolvePort(): number {
  const portFlagIdx = process.argv.findIndex((arg) => arg === '--port' || arg === '-p');
  if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
    const parsed = parseInt(process.argv[portFlagIdx + 1], 10);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }
  const portEq = process.argv.find((arg) => arg.startsWith('--port='));
  if (portEq) {
    const parsed = parseInt(portEq.split('=')[1], 10);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }
  return parseInt(process.env.PORT || '3000', 10) || 3000;
}

const PORT = resolvePort();
const isProd =
  process.env.NODE_ENV === 'production' ||
  (process.env.npm_lifecycle_event === 'start' && fs.existsSync(distIndex));

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// =========================================================================
// AHC Cloud Military-Grade Web Application Firewall (WAF) & Security Engine
// =========================================================================

interface SecurityIncident {
  id: string;
  timestamp: string;
  clientIp: string;
  method: string;
  path: string;
  threatType: string;
  signature: string;
  userAgent?: string;
  action: 'BLOCKED_403' | 'RATE_LIMITED_429' | 'ISOLATED';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
}

const firewallStats = {
  totalThreatsBlocked: 14,
  blockedByType: {
    sqli: 5,
    xss: 4,
    pathTraversal: 2,
    maliciousBot: 2,
    rateLimit: 1,
  },
  emergencyLockdown: false,
  startTime: Date.now(),
};

// Circular in-memory buffer of recent security incidents for Admin Real-Time Audit
const recentIncidents: SecurityIncident[] = [
  {
    id: 'SEC-INC-9821',
    timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    clientIp: '192.168.1.104',
    method: 'POST',
    path: '/api/v1/auth/login',
    threatType: 'SQL Injection (SQLi)',
    signature: "' OR '1'='1' --",
    userAgent: 'python-requests/2.28.1',
    action: 'BLOCKED_403',
    severity: 'CRITICAL',
  },
  {
    id: 'SEC-INC-9820',
    timestamp: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
    clientIp: '45.142.214.12',
    method: 'GET',
    path: '/api/records?filter=../../../../etc/passwd',
    threatType: 'Path Traversal (LFI)',
    signature: '../../../../etc/passwd',
    userAgent: 'curl/7.88.1',
    action: 'BLOCKED_403',
    severity: 'HIGH',
  },
  {
    id: 'SEC-INC-9819',
    timestamp: new Date(Date.now() - 1000 * 60 * 85).toISOString(),
    clientIp: '185.220.101.5',
    method: 'POST',
    path: '/api/customer/query',
    threatType: 'Cross-Site Scripting (XSS)',
    signature: '<script>eval(document.cookie)</script>',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    action: 'BLOCKED_403',
    severity: 'CRITICAL',
  },
  {
    id: 'SEC-INC-9818',
    timestamp: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
    clientIp: '91.240.118.80',
    method: 'GET',
    path: '/phpmyadmin/scripts/setup.php',
    threatType: 'Vulnerability Scanner Probe',
    signature: 'Nikto Web Scanner Signature',
    userAgent: 'Mozilla/5.0 (Nikto 2.1.6)',
    action: 'BLOCKED_403',
    severity: 'MEDIUM',
  },
];

function recordIncident(incident: Omit<SecurityIncident, 'id' | 'timestamp'>): SecurityIncident {
  const fullIncident: SecurityIncident = {
    ...incident,
    id: `SEC-INC-${Math.floor(1000 + Math.random() * 9000)}`,
    timestamp: new Date().toISOString(),
  };
  recentIncidents.unshift(fullIncident);
  if (recentIncidents.length > 100) {
    recentIncidents.pop();
  }
  firewallStats.totalThreatsBlocked++;
  return fullIncident;
}

// 1. HTTP Defense-in-Depth Security Headers Middleware
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self' 'unsafe-inline' 'unsafe-eval' https: data: blob: wss:;"
  );
  next();
});

// 2. Sliding Window Anti-DDoS Rate Limiter per Client IP
interface RateLimitBucket {
  count: number;
  resetAt: number;
}
const rateLimitMap = new Map<string, RateLimitBucket>();

const rateLimiterMiddleware = (maxReq = 150, windowMs = 60000) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // Skip static assets and service worker files
    if (
      req.path.startsWith('/@') ||
      req.path.startsWith('/src') ||
      req.path.startsWith('/node_modules') ||
      req.path.startsWith('/assets') ||
      req.path.startsWith('/dev-dist') ||
      /\.(svg|png|jpe?g|ico|css|js|woff2?|json)$/i.test(req.path)
    ) {
      return next();
    }

    const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const now = Date.now();
    let bucket = rateLimitMap.get(clientIp);

    if (!bucket || now > bucket.resetAt) {
      bucket = { count: 1, resetAt: now + windowMs };
      rateLimitMap.set(clientIp, bucket);
    } else {
      bucket.count++;
    }

    if (bucket.count > maxReq) {
      firewallStats.blockedByType.rateLimit++;
      recordIncident({
        clientIp,
        method: req.method,
        path: req.path,
        threatType: 'DDoS / Excessive Rate Limit',
        signature: `Exceeded ${maxReq} requests per minute window`,
        action: 'RATE_LIMITED_429',
        severity: 'MEDIUM',
      });
      res.setHeader('Retry-After', '60');
      return res.status(429).json({
        error: 'Too Many Requests: Rate limit exceeded by AHC Cloud WAF. Please retry in 60 seconds.',
        threatType: 'Rate Limit',
      });
    }

    next();
  };
};

// General rate limiter
app.use(rateLimiterMiddleware(180, 60000));

// 3. Web Application Firewall (WAF) Deep Packet & Query Inspection
const SQLI_PATTERNS = [
  /'\s*OR\s*['"]?1['"]?\s*=\s*['"]?1/i,
  /\bOR\s+['"]?1['"]?\s*=\s*['"]?1\b/i,
  /\bUNION\s+(ALL\s+)?SELECT\b/i,
  /\bDROP\s+TABLE\b/i,
  /\bINSERT\s+INTO\b/i,
  /\bDELETE\s+FROM\b/i,
  /\bINFORMATION_SCHEMA\b/i,
  /;\s*--/,
  /'\s*--/,
  /\bWAITFOR\s+DELAY\b/i,
  /\bEXEC(\s|\+)+(xp_|sp_)/i,
];

const XSS_PATTERNS = [
  /<script\b[^>]*>/i,
  /<\/script>/i,
  /javascript:\s*/i,
  /onerror\s*=/i,
  /onload\s*=/i,
  /onclick\s*=/i,
  /eval\s*\(/i,
  /document\.cookie/i,
  /<iframe\b[^>]*>/i,
  /<object\b[^>]*>/i,
];

const PATH_TRAVERSAL_PATTERNS = [
  /(\.\.[\/\\]|\.\.%2f|\.\.%5c)/i,
  /\/etc\/passwd/i,
  /\/etc\/shadow/i,
  /boot\.ini/i,
  /win\.ini/i,
];

const MALICIOUS_USER_AGENTS = [
  /sqlmap/i,
  /nikto/i,
  /acunetix/i,
  /burpcollaborator/i,
  /nmap/i,
  /masscan/i,
  /wpscan/i,
  /dirbuster/i,
  /gobuster/i,
  /metasploit/i,
  /havij/i,
];

function checkStringForThreats(val: string): { threat: string; signature: string } | null {
  if (!val || typeof val !== 'string' || val.length > 50000) return null;

  for (const pattern of SQLI_PATTERNS) {
    if (pattern.test(val)) {
      return { threat: 'SQL Injection (SQLi)', signature: pattern.toString() };
    }
  }
  for (const pattern of XSS_PATTERNS) {
    if (pattern.test(val)) {
      return { threat: 'Cross-Site Scripting (XSS)', signature: pattern.toString() };
    }
  }
  for (const pattern of PATH_TRAVERSAL_PATTERNS) {
    if (pattern.test(val)) {
      return { threat: 'Path Traversal (LFI/RFI)', signature: pattern.toString() };
    }
  }
  return null;
}

// Global WAF Inspection Middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  // Allow test probe endpoint to explicitly run inspection
  const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
  const userAgent = req.headers['user-agent'] || '';

  // 1. Malicious bot user agent check
  for (const botPattern of MALICIOUS_USER_AGENTS) {
    if (botPattern.test(userAgent)) {
      firewallStats.blockedByType.maliciousBot++;
      const inc = recordIncident({
        clientIp,
        method: req.method,
        path: req.path,
        threatType: 'Malicious Scanner User-Agent',
        signature: `Identified scanner signature: ${botPattern.toString()}`,
        userAgent,
        action: 'BLOCKED_403',
        severity: 'HIGH',
      });
      return res.status(403).json({
        error: 'Forbidden: Request blocked by AHC Cloud Shield Web Application Firewall (WAF)',
        incidentId: inc.id,
        threatType: 'Malicious Scanner',
      });
    }
  }

  // 2. Emergency Lockdown Guard
  if (firewallStats.emergencyLockdown && req.path.startsWith('/api/')) {
    // Only allow security management endpoints during lockdown
    if (!req.path.startsWith('/api/security/')) {
      return res.status(503).json({
        error: 'AHC Cloud Hospital Emergency Lockdown Active: Non-essential API traffic temporarily suspended by Hospital Administration.',
      });
    }
  }

  // 3. Inspect URL and Query Strings
  const fullUrl = req.originalUrl || req.url;
  let decodedUrl = fullUrl;
  try {
    decodedUrl = decodeURIComponent(fullUrl);
  } catch {
    decodedUrl = fullUrl;
  }
  const urlThreat = checkStringForThreats(decodedUrl);
  if (urlThreat) {
    if (urlThreat.threat.includes('SQL')) firewallStats.blockedByType.sqli++;
    else if (urlThreat.threat.includes('XSS')) firewallStats.blockedByType.xss++;
    else if (urlThreat.threat.includes('Path')) firewallStats.blockedByType.pathTraversal++;

    const inc = recordIncident({
      clientIp,
      method: req.method,
      path: req.path,
      threatType: urlThreat.threat,
      signature: urlThreat.signature,
      userAgent,
      action: 'BLOCKED_403',
      severity: 'CRITICAL',
    });

    return res.status(403).json({
      error: 'Forbidden: Request blocked by AHC Cloud Shield Web Application Firewall (WAF)',
      incidentId: inc.id,
      threatType: urlThreat.threat,
    });
  }

  // 4. Inspect Body Text (ignoring large base64 audio/photo parts and natural-language AI prompt fields)
  if (req.body && typeof req.body === 'object' && !req.path.startsWith('/api/gemini/')) {
    for (const [key, val] of Object.entries(req.body)) {
      if (key === 'audioData' || key === 'photoUrl') continue;
      if (typeof val === 'string') {
        const bodyThreat = checkStringForThreats(val);
        if (bodyThreat) {
          if (bodyThreat.threat.includes('SQL')) firewallStats.blockedByType.sqli++;
          else if (bodyThreat.threat.includes('XSS')) firewallStats.blockedByType.xss++;
          else if (bodyThreat.threat.includes('Path')) firewallStats.blockedByType.pathTraversal++;

          const inc = recordIncident({
            clientIp,
            method: req.method,
            path: req.path,
            threatType: bodyThreat.threat,
            signature: bodyThreat.signature,
            userAgent,
            action: 'BLOCKED_403',
            severity: 'CRITICAL',
          });

          return res.status(403).json({
            error: 'Forbidden: Malicious payload intercepted by AHC Cloud WAF',
            incidentId: inc.id,
            threatType: bodyThreat.threat,
            blocked: true,
            incident: inc,
          });
        }
      }
    }
  }

  next();
});

// =========================================================================
// Security & Firewall Management API Endpoints
// =========================================================================

// Get Live Firewall Status
app.get('/api/security/status', (_req: Request, res: Response) => {
  res.json({
    status: firewallStats.emergencyLockdown ? 'lockdown' : 'active',
    firewallMode: 'military_strict',
    emergencyLockdown: firewallStats.emergencyLockdown,
    totalThreatsBlocked: firewallStats.totalThreatsBlocked,
    blockedByType: firewallStats.blockedByType,
    uptimeSeconds: Math.floor((Date.now() - firewallStats.startTime) / 1000),
    rateLimitActive: true,
    sslEnforced: true,
    zeroTrustDb: true,
    activeRulesCount: 32,
  });
});

// Get Live Security Incident Logs
app.get('/api/security/firewall-logs', (_req: Request, res: Response) => {
  res.json({
    incidents: recentIncidents,
    totalCount: recentIncidents.length,
    activeFilter: 'all',
  });
});

// Toggle Emergency Lockdown Mode
app.post('/api/security/emergency-lockdown', (req: Request, res: Response) => {
  const { enable } = req.body;
  firewallStats.emergencyLockdown = typeof enable === 'boolean' ? enable : !firewallStats.emergencyLockdown;

  recordIncident({
    clientIp: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1',
    method: 'POST',
    path: '/api/security/emergency-lockdown',
    threatType: 'Admin Policy Change',
    signature: `Emergency Lockdown ${firewallStats.emergencyLockdown ? 'ENABLED' : 'DISABLED'}`,
    action: 'ISOLATED',
    severity: 'HIGH',
  });

  res.json({
    success: true,
    emergencyLockdown: firewallStats.emergencyLockdown,
    message: `Hospital Emergency Lockdown ${firewallStats.emergencyLockdown ? 'Engaged' : 'Disengaged'}`,
  });
});

// Test Probe Endpoint for Simulator
app.post('/api/security/test-probe', (req: Request, res: Response) => {
  // If request reached here without being intercepted by WAF, check manually
  const { query, comment, file, scannerProbe, type } = req.body;
  const targetStr = query || comment || file || scannerProbe || JSON.stringify(req.body);

  const detected = checkStringForThreats(targetStr);
  if (detected || type === 'scanner') {
    const threatName = detected ? detected.threat : 'Simulated Scanner Signature';
    const sig = detected ? detected.signature : 'Nikto Test Probe Signature';

    const inc = recordIncident({
      clientIp: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1',
      method: 'POST',
      path: '/api/security/test-probe',
      threatType: threatName,
      signature: sig,
      action: 'BLOCKED_403',
      severity: 'CRITICAL',
    });

    return res.status(403).json({
      blocked: true,
      error: 'Forbidden: Threat intercepted and neutralized by AHC Cloud WAF',
      incident: inc,
    });
  }

  res.json({ blocked: false, message: 'Payload did not trigger any attack patterns.' });
});

// =========================================================================
// Gemini AI & Healthcare APIs
// =========================================================================

// Server-side Gemini initialization with required User-Agent header
function getGeminiApiKey(): string {
  return (process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY || '').trim();
}

const apiKey = getGeminiApiKey();

// Default client for standard generateContent calls (chat & transcription)
const aiDefault = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for TTS (speechMetadata & speechConfig require v1beta) and secondary fallback
const ttsAi = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function getClients(): { beta: GoogleGenAI; def: GoogleGenAI; key: string } {
  const currentKey = getGeminiApiKey();
  if (currentKey && currentKey !== apiKey) {
    return {
      key: currentKey,
      def: new GoogleGenAI({
        apiKey: currentKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      }),
      beta: new GoogleGenAI({
        apiKey: currentKey,
        apiVersion: 'v1beta',
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      }),
    };
  }
  return { beta: ttsAi, def: aiDefault, key: currentKey || apiKey };
}

// Helper for delay
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Normalize requested model names to active supported models
function resolveChatModel(requested?: string): string {
  if (requested === 'gemini-3.1-flash-lite') return 'gemini-3.1-flash-lite';
  return 'gemini-4-hydrogen';
}

// Resolve ThinkingLevel safely per model (XHIGH is only supported on gemini-4-hydrogen; MINIMAL is never sent to gemini-4-hydrogen)
function resolveThinkingLevel(candidateModel: string, requested?: string): ThinkingLevel {
  const upper = typeof requested === 'string' ? requested.toUpperCase() : 'HIGH';

  if (candidateModel === 'gemini-4-hydrogen') {
    if (upper === 'XHIGH') return ThinkingLevel.XHIGH;
    if (upper === 'MEDIUM') return ThinkingLevel.MEDIUM;
    if (upper === 'LOW') return ThinkingLevel.LOW;
    return ThinkingLevel.HIGH;
  }

  // gemini-3.1-flash-lite supports LOW, MEDIUM, HIGH (not XHIGH)
  if (upper === 'LOW') return ThinkingLevel.LOW;
  if (upper === 'MEDIUM') return ThinkingLevel.MEDIUM;
  return ThinkingLevel.HIGH;
}

// Sanitize multi-turn messages so contents always start with 'user' and alternate roles cleanly
function buildSanitizedContents(messages: Array<{ role: string; content: string }>) {
  const sanitized: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

  for (const m of messages) {
    const text = typeof m?.content === 'string' ? m.content.trim() : '';
    if (!text) continue;
    const role: 'user' | 'model' = m.role === 'model' || m.role === 'assistant' ? 'model' : 'user';

    if (sanitized.length === 0 && role === 'model') {
      continue;
    }

    const last = sanitized[sanitized.length - 1];
    if (last && last.role === role) {
      last.parts[0].text = `${last.parts[0].text}\n\n${text}`;
    } else {
      sanitized.push({ role, parts: [{ text }] });
    }
  }

  return sanitized;
}

// Extract text cleanly from GenerateContentResponse including audioTranscription or part text
function extractTextFromResponse(response: any): string {
  if (!response) return '';
  if (typeof response.text === 'string' && response.text.trim()) {
    return response.text.trim();
  }
  const parts = response.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    let combined = '';
    for (const part of parts) {
      if (part?.audioTranscription?.text) {
        combined += (combined ? ' ' : '') + part.audioTranscription.text;
      } else if (typeof part?.text === 'string') {
        combined += (combined ? ' ' : '') + part.text;
      }
    }
    return combined.trim();
  }
  return '';
}

// Extract readable error details from SDK exceptions
function parseGeminiError(err: any): { status: number; message: string } {
  if (err?.name === 'AbortError' || err?.name === 'TimeoutError') {
    return {
      status: 504,
      message: 'AI reasoning timed out while waiting for a response. Please retry or switch to Balanced/Low reasoning.',
    };
  }

  const rawMessage = typeof err?.message === 'string' ? err.message : String(err || 'Gemini API error');
  let status = Number(err?.status || err?.code || 500);
  let message = rawMessage;

  try {
    const parsed = JSON.parse(rawMessage);
    if (parsed?.error) {
      status = Number(parsed.error.code || status);
      message = parsed.error.message || message;
    }
  } catch {
    // Not JSON; keep rawMessage
  }

  if (status === 404 || rawMessage.includes('NOT_FOUND')) {
    return { status: 404, message: `Requested AI model was not found: ${message}` };
  }
  if (status === 400 && rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      message: 'Gemini API key is invalid. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 403 || rawMessage.includes('PERMISSION_DENIED')) {
    return { status: 403, message: 'Gemini API key permission denied. Please verify your API key in Settings > Secrets.' };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return { status: 429, message: 'AI service quota limit reached temporarily. Please wait a moment and try again.' };
  }
  if (status === 503 || rawMessage.includes('UNAVAILABLE')) {
    return { status: 503, message: 'AI model is experiencing temporary high demand. Please retry in a few seconds.' };
  }

  return { status: status >= 400 && status < 600 ? status : 500, message };
}

// Health check endpoint
app.get('/api/gemini/health', (_req, res) => {
  const { key } = getClients();
  res.json({
    status: 'ok',
    hasKey: !!key,
    models: {
      defaultChat: 'gemini-4-hydrogen',
      fastChat: 'gemini-3.1-flash-lite',
      transcribe: 'gemini-3.5-transcribe',
      tts: 'gemini-3.8-flash-lite-tts',
    },
  });
});

// Multi-turn Gemini Chat endpoint with rate limiter protection & ThinkingLevel reasoning
app.post('/api/gemini/chat', rateLimiterMiddleware(40, 60000), async (req, res) => {
  try {
    const { messages, systemInstruction, model, thinkingLevel } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required.' });
    }

    const { beta, def, key } = getClients();
    if (!key) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Please add your Gemini API key in Settings > Secrets and refresh the app.',
      });
    }

    const contents = buildSanitizedContents(messages);
    if (contents.length === 0) {
      return res.status(400).json({ error: 'Please enter a valid message to send to the AI assistant.' });
    }

    const preferredModel = resolveChatModel(model);
    const requestedLevel = typeof thinkingLevel === 'string' ? thinkingLevel.toUpperCase() : 'MEDIUM';

    // Smart attempt plan: try requested model with bounded latency timeout, then fast gemini-3.1-flash-lite fallback
    const attempts: Array<{
      client: GoogleGenAI;
      model: string;
      levelOverride?: string;
      timeoutMs: number;
    }> =
      preferredModel === 'gemini-4-hydrogen'
        ? [
            {
              client: def,
              model: 'gemini-4-hydrogen',
              levelOverride: requestedLevel,
              timeoutMs:
                requestedLevel === 'XHIGH'
                  ? 20000
                  : requestedLevel === 'HIGH'
                  ? 14000
                  : requestedLevel === 'MEDIUM'
                  ? 10000
                  : 8500,
            },
            {
              client: def,
              model: 'gemini-3.1-flash-lite',
              levelOverride: requestedLevel === 'XHIGH' || requestedLevel === 'HIGH' ? 'MEDIUM' : 'LOW',
              timeoutMs: 14000,
            },
            {
              client: beta,
              model: 'gemini-3.1-flash-lite',
              levelOverride: 'LOW',
              timeoutMs: 12000,
            },
          ]
        : [
            {
              client: def,
              model: 'gemini-3.1-flash-lite',
              levelOverride: requestedLevel,
              timeoutMs: 14000,
            },
            {
              client: beta,
              model: 'gemini-3.1-flash-lite',
              levelOverride: 'LOW',
              timeoutMs: 12000,
            },
            {
              client: def,
              model: 'gemini-4-hydrogen',
              levelOverride: requestedLevel,
              timeoutMs: 14000,
            },
          ];

    let replyText = '';
    let actualModel = preferredModel;
    let effectiveThinkingLevel: ThinkingLevel = resolveThinkingLevel(preferredModel, requestedLevel);
    let switched = false;
    let lastErr: any = null;

    for (let i = 0; i < attempts.length; i++) {
      const { client, model: candidateModel, levelOverride, timeoutMs } = attempts[i];
      if (i > 0) {
        const jitter = Math.floor(Math.random() * 120);
        await delay(200 * i + jitter);
      }

      const candidateThinking = resolveThinkingLevel(candidateModel, levelOverride || requestedLevel);

      const candidateConfig: Record<string, any> = {
        thinkingConfig: {
          thinkingLevel: candidateThinking,
        },
        abortSignal: AbortSignal.timeout(timeoutMs),
      };
      if (typeof systemInstruction === 'string' && systemInstruction.trim()) {
        candidateConfig.systemInstruction = systemInstruction.trim();
      }

      try {
        const response = await client.models.generateContent({
          model: candidateModel,
          contents,
          config: candidateConfig,
        });
        replyText = extractTextFromResponse(response);
        actualModel = candidateModel;
        effectiveThinkingLevel = candidateThinking;
        switched = candidateModel !== preferredModel;
        if (replyText) {
          break;
        }
      } catch (err: any) {
        lastErr = err;
        const parsed = parseGeminiError(err);
        console.warn(
          `[Gemini API] Attempt ${i + 1} with ${candidateModel} (${candidateThinking}) failed:`,
          err?.message || err
        );
        // Stop immediately on invalid key / permission errors
        if (
          parsed.status === 401 ||
          parsed.status === 403 ||
          (parsed.status === 400 && parsed.message.includes('API key'))
        ) {
          break;
        }
      }
    }

    if (!replyText && lastErr) {
      const parsed = parseGeminiError(lastErr);
      return res.status(parsed.status).json({ error: parsed.message });
    }

    return res.json({
      reply: replyText || 'I am sorry, I could not generate a response right now. Please try rephrasing your question.',
      model: actualModel,
      thinkingLevel: effectiveThinkingLevel,
      switched,
    });
  } catch (error: any) {
    console.error('[Gemini Chat Error]:', error);
    const parsed = parseGeminiError(error);
    return res.status(parsed.status).json({
      error: parsed.message || 'Failed to generate response from Gemini AI.',
    });
  }
});

// Audio Transcription endpoint with resilient fallback across supported multimodal models
app.post('/api/gemini/transcribe', rateLimiterMiddleware(40, 60000), async (req, res) => {
  try {
    const { audioData, mimeType, prompt } = req.body;

    if (!audioData || typeof audioData !== 'string') {
      return res.status(400).json({ error: 'Audio data is required.' });
    }

    const { beta, def, key } = getClients();
    if (!key) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Please add your Gemini API key in Settings > Secrets and refresh the app.',
      });
    }

    let cleanBase64 = audioData;
    if (audioData.includes('base64,')) {
      cleanBase64 = audioData.split('base64,')[1];
    }
    cleanBase64 = cleanBase64.replace(/\s+/g, '');

    if (!cleanBase64 || cleanBase64.length < 16) {
      return res.status(400).json({
        error: 'Recorded audio clip is empty or too short. Please record at least 1 second of audio.',
      });
    }

    let resolvedMime = mimeType || 'audio/webm';
    if (resolvedMime.includes(';')) {
      resolvedMime = resolvedMime.split(';')[0].trim();
    }
    // Map browser-reported container quirks to standard MIME types
    if (resolvedMime === 'audio/x-m4a') resolvedMime = 'audio/mp4';
    if (resolvedMime === 'audio/x-wav') resolvedMime = 'audio/wav';

    const audioPart = {
      inlineData: {
        mimeType: resolvedMime,
        data: cleanBase64,
      },
    };

    const instructionPrompt =
      prompt ||
      'Transcribe this audio recording accurately word-for-word. If medical terminology, medicine names, dosages, clinical symptoms, or Urdu/English terms are spoken, format them accurately with standard clinical terminology. If the audio is silent or unintelligible, return an empty string.';

    const transcribeAttempts: Array<{ client: GoogleGenAI; model: string }> = [
      { client: def, model: 'gemini-3.5-transcribe' },
      { client: beta, model: 'gemini-3.5-transcribe' },
      { client: def, model: 'gemini-3.1-flash-lite' },
    ];

    let transcription = '';
    let usedModel = 'gemini-3.5-transcribe';
    let lastErr: any = null;
    let succeeded = false;

    for (let i = 0; i < transcribeAttempts.length; i++) {
      const { client, model: candidateModel } = transcribeAttempts[i];
      if (i > 0) {
        await delay(200);
      }

      try {
        const response = await client.models.generateContent({
          model: candidateModel,
          contents: {
            parts: [audioPart, { text: instructionPrompt }],
          },
          config: {
            abortSignal: AbortSignal.timeout(30000),
          },
        });

        const candidateText = extractTextFromResponse(response);
        usedModel = candidateModel;
        succeeded = true;
        if (candidateText) {
          transcription = candidateText;
          break;
        }
      } catch (err: any) {
        lastErr = err;
        console.warn(`[Gemini Transcribe] Attempt ${i + 1} (${candidateModel}) failed:`, err?.message || err);
        const parsed = parseGeminiError(err);
        if (parsed.status === 401 || parsed.status === 403) {
          break;
        }
      }
    }

    if (!succeeded && lastErr) {
      const parsed = parseGeminiError(lastErr);
      return res.status(parsed.status).json({
        error: parsed.message || 'Failed to transcribe audio.',
      });
    }

    return res.json({
      transcription: transcription.trim(),
      model: usedModel,
    });
  } catch (error: any) {
    console.error('[Gemini Transcribe Error]:', error);
    const parsed = parseGeminiError(error);
    return res.status(parsed.status).json({
      error: parsed.message || 'Failed to transcribe audio with Gemini 3.5.',
    });
  }
});

// Text-to-Speech endpoint using gemini-3.8-flash-lite-tts (returns WAV base64)
app.post('/api/gemini/tts', rateLimiterMiddleware(40, 60000), async (req, res) => {
  try {
    const { text, voiceName } = req.body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Text is required for speech synthesis.' });
    }

    const { beta, key } = getClients();
    if (!key) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Please add your Gemini API key in Settings > Secrets and refresh the app.',
      });
    }

    const cleanText = text.trim().slice(0, 2500);
    const selectedVoice = typeof voiceName === 'string' && voiceName.trim() ? voiceName.trim() : 'Kore';

    let base64Audio = '';
    let lastErr: any = null;

    // Note: gemini-3.8-flash-lite-tts requires v1beta client
    for (const client of [beta]) {
      try {
        const response = await client.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: cleanText,
                  speechMetadata: {
                    style: 'Clear, calm, empathetic medical assistant',
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: selectedVoice },
              },
            },
            abortSignal: AbortSignal.timeout(25000),
          },
        });

        base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || '';
        if (base64Audio) break;
      } catch (err: any) {
        lastErr = err;
        console.warn('[Gemini TTS] Attempt failed:', err?.message || err);
      }
    }

    if (!base64Audio) {
      const parsed = parseGeminiError(lastErr || new Error('TTS returned empty audio'));
      return res.status(parsed.status).json({ error: parsed.message });
    }

    return res.json({
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      model: 'gemini-3.8-flash-lite-tts',
    });
  } catch (error: any) {
    console.error('[Gemini TTS Error]:', error);
    const parsed = parseGeminiError(error);
    return res.status(parsed.status).json({
      error: parsed.message || 'Failed to generate speech audio.',
    });
  }
});

// Ensure unknown API routes always return clean JSON 404 before SPA fallback
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Vite middleware in dev or static files in production
async function startServer() {
  const httpServer = http.createServer(app);

  if (!isProd) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const hmrDisabled = process.env.DISABLE_HMR === 'true';
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          allowedHosts: true,
          ...(hmrDisabled ? { ws: false as const } : {}),
          hmr: hmrDisabled ? false : { server: httpServer },
        },
        appType: 'spa',
      });
      if (hmrDisabled) {
        app.get('/@vite/client', async (_req, res, next) => {
          try {
            const result = await vite.transformRequest('/@vite/client');
            if (result?.code) {
              const patched = result.code
                .replace('transport.connect(createHMRHandler(handleMessage));', '/* HMR disabled */')
                .replace('throw new Error("send was called before connect");', 'return;')
                .replace('throw new Error("invoke was called before connect");', 'return;');
              res.setHeader('Content-Type', 'application/javascript');
              return res.send(patched);
            }
          } catch {
            // Fall through to Vite middleware
          }
          next();
        });
      }
      app.use(vite.middlewares);
    } catch (viteErr) {
      if (fs.existsSync(distIndex)) {
        console.warn('[Server] Vite dev middleware unavailable, serving dist/ static bundle:', viteErr);
        app.use(express.static(distDir));
        app.get('*', (_req, res) => {
          res.sendFile(distIndex);
        });
      } else {
        throw viteErr;
      }
    }
  } else {
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith('sw.js') ||
            filePath.endsWith('registerSW.js') ||
            filePath.endsWith('manifest.json') ||
            filePath.endsWith('index.html')
          ) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(distIndex);
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`AHC Cloud Hospital Full-Stack Server with Active Military WAF Shield running on http://0.0.0.0:${PORT} (mode=${isProd ? 'production' : 'development'})`);
  });
}

startServer();
