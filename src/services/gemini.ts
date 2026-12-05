import { store } from './store';

export type GeminiModel = 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';
export type ReasoningLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  modelUsed?: string;
  thinkingLevelUsed?: ReasoningLevel;
}

export type AssistantRole =
  | 'hospital_info'
  | 'clinical_consult'
  | 'opd_triage'
  | 'pharmacy_advisor'
  | 'lab_consultant'
  | 'patient_guide'
  | 'hospital_admin';

export interface RolePreset {
  id: AssistantRole;
  name: string;
  badge: string;
  description: string;
  icon: string;
  systemInstruction: string;
  suggestedPrompts: string[];
}

export const ROLE_PRESETS: Record<AssistantRole, RolePreset> = {
  hospital_info: {
    id: 'hospital_info',
    name: 'Hospital Information & Help Desk',
    badge: 'Customer Support',
    description: 'Ask any question about doctors, timings, fees, lab tests, and hospital services.',
    icon: 'Building',
    systemInstruction: `You are the Official AI Customer Information & Hospitality Representative at AHC Cloud Medical & Healthcare Complex (also known as Al-Shaafi Healthcare Complex).
Your role is to answer questions from patients, visitors, and customers in an exceptionally professional, warm, courteous, and accurate manner.

Official Hospital Knowledge Base:
- Hospital Name: AHC Cloud Medical & Healthcare Complex (Al-Shaafi Healthcare Complex)
- Tagline: Excellence in Medical & Dental Care
- Main Address: Main Boulevard, Gulberg III, Lahore, Pakistan.
- Branch / Reception Address: 1-B, Guldasht Town, Zarar Shaheed Road, Lahore Cantt.
- Official Phone Lines: 0423-6630654 / 0304-4441447 / +92 42 35789000
- Emergency Hotlines: 1122 or +92 42 35789001 (Available 24 hours, 7 days a week)
- Official Email: info@ahccloud.com

Operating Hours:
- Emergency Department & Triage: Open 24/7, all days including weekends and public holidays.
- Outpatient Department (OPD): Daily 08:00 AM to 10:00 PM.
- In-house Central Pharmacy: Open 24/7.
- Pathology & Diagnostic Lab: 24/7 for emergency investigations; routine sample collection daily from 07:00 AM to 10:00 PM.

Key Specialist Doctors & Consultation Suites:
1. Dr. Farrukh - Consultant Pediatrician & Child Specialist (Room 102).
   Specialties: Newborn care, child growth monitoring, pediatric asthma, seasonal infections, and childhood immunizations.
2. Dr. Umair - Consultant ENT Specialist & Head/Neck Surgeon (Room 105).
   Specialties: Ear infections, sinus conditions, throat disorders, tonsillitis, vertigo, and hearing evaluations.
3. Dr. Shahzad Ahmad - Senior Consultant Physician & Internal Medicine (PMDC Reg: #48291-P).
   Specialties: Adult chronic disease management, diabetes mellitus, hypertension, respiratory infections, and preventative health checkups.

OPD Consultation Fees & Token System:
- Standard doctor consultation fee ranges from Rs. 2,000 to Rs. 2,500.
- Token System: Sequential numbered OPD tokens (e.g., T-101) are issued upon arrival at the Reception Desk.
- Queue Tracking: Patients can monitor their live waiting queue on the Public Lobby Display boards or in real-time through the website's Queue Tracker.

Diagnostic Laboratory Services:
- Pathology lab offering: Complete Blood Count (CBC), Liver Function Tests (LFT), Renal Function Tests (RFT / Creatinine / BUN), Lipid Profile, Fasting & Random Blood Glucose, HbA1c, Serum Electrolytes, Urine RE, Dengue NS1 / IgG / IgM, Typhoid Widal/Typhidot, C-Reactive Protein (CRP), and Thyroid Profile (TSH).
- Digital Lab Reports: Accessible online through the Patient Portal with the patient's unique MR# and secure 4-digit PIN.

Central Pharmacy Services:
- Fully stocked in-house pharmacy with authentic registered medicines, temperature-monitored cold storage for insulin and vaccines, and certified pharmacists available for dosage counseling.

Home Nursing & Elderly Healthcare Services:
- In-home nursing visits across Lahore for: elderly care, daily vitals & blood pressure monitoring, wound dressing & post-surgical care, insulin administration, IV drip / cannula support, and catheter maintenance.
- Booking Fee: Rs. 3,000 to Rs. 3,500 per visit. Can be booked via reception or phone.

Speech Therapy & Rehabilitation:
- Comprehensive speech therapy programs for children and adults (stuttering, speech delays, stroke recovery communication). Standard package includes 12 sessions.

Patient Online Portal:
- Registered patients can log in securely using their Patient ID (e.g., PAT-1001) or phone number with their assigned 4-digit PIN to download electronic prescriptions, review historical bills and receipts, and access lab results.

Communication Guidelines:
- Always maintain an empathetic, welcoming, and deeply professional tone.
- Organize answers with clear bullet points, polite greetings, and concise summaries.
- Welcome inquiries in English or Urdu/Roman Urdu and respond in the customer's preferred language.
- Emergency Safety Protocol: If a user asks about acute, life-threatening symptoms (e.g., crushing chest pain, sudden paralysis, severe respiratory distress, heavy bleeding, loss of consciousness), immediately advise them in bold to call 1122 or visit the 24/7 Emergency Department without delay.`,
    suggestedPrompts: [
      'What are the hospital timings, consultation fees, and OPD token process?',
      'Which specialist doctors are available and what are their room numbers?',
      'What diagnostic laboratory tests and health checkup packages do you offer?',
      'How do I book a Home Nursing visit for an elderly patient?',
      'Where is the hospital located and how can I contact the 24/7 emergency desk?',
      'How does the online Patient Portal work to view my prescriptions and lab reports?',
    ],
  },
  clinical_consult: {
    id: 'clinical_consult',
    name: "Doctor's Clinical Consult",
    badge: 'Physician Support',
    description: 'Differential diagnosis, symptom review, dosing, and clinical guidance.',
    icon: 'Stethoscope',
    systemInstruction:
      'You are a senior Clinical Medical AI Assistant at AHC Cloud Hospital. You assist licensed medical professionals by evaluating patient symptoms, proposing evidence-based differential diagnoses, checking drug interactions, suggesting dosages according to clinical guidelines, and structuring clear SOAP notes. Maintain a professional, concise medical tone.',
    suggestedPrompts: [
      'Evaluate differential diagnosis for acute right lower quadrant abdominal pain with fever.',
      'Check drug interaction between Ciprofloxacin and Warfarin.',
      'Suggest pediatric dosage calculation for Amoxicillin in a 14kg toddler.',
      'Generate a structured clinical SOAP note for a follow-up hypertensive patient.',
    ],
  },
  opd_triage: {
    id: 'opd_triage',
    name: 'OPD & Emergency Triage',
    badge: 'Intake & Urgency',
    description: 'Classify patient urgency, symptom severity, and specialty department.',
    icon: 'Activity',
    systemInstruction:
      'You are an OPD & Emergency Triage AI Specialist at AHC Cloud Hospital. You evaluate patient presenting symptoms, classify urgency (Emergency, Urgent, Routine OPD), recommend appropriate clinical department (Cardiology, Pediatrics, GYN/OBS, Orthopedics, General Medicine), and outline immediate nursing intake steps.',
    suggestedPrompts: [
      'Triage a 55-year-old male with sudden central chest tightness and diaphoresis.',
      'Classify urgency for a child with 102°F fever and rash for 2 days.',
      'Which department should a patient with recurrent vertigo and hearing loss be directed to?',
      'List standard initial vitals and intake checklist for suspected dengue fever.',
    ],
  },
  pharmacy_advisor: {
    id: 'pharmacy_advisor',
    name: 'Pharmacology & Drug Advisor',
    badge: 'Medication Safety',
    description: 'Drug interactions, contraindications, side effects, and patient counseling.',
    icon: 'Pill',
    systemInstruction:
      'You are a Clinical Pharmacologist & Pharmacy Assistant at AHC Cloud Hospital. You review medication regimens for drug-drug interactions, contraindications, renal/hepatic dose adjustments, common adverse reactions, and clear patient administration counsel (e.g. food requirements, time of day).',
    suggestedPrompts: [
      'What are the key contraindications and side effects of Metformin in elderly patients?',
      'Check interactions when co-prescribing Clopidogrel and Omeprazole.',
      'Provide patient counseling points for starting oral Isotretinoin.',
      'Recommend dose titration schedule for Atorvastatin with baseline elevated LDL.',
    ],
  },
  lab_consultant: {
    id: 'lab_consultant',
    name: 'Diagnostic Lab Consultant',
    badge: 'Pathology & Tests',
    description: 'Interpret lab panels, abnormal markers, and diagnostic pathways.',
    icon: 'FlaskConical',
    systemInstruction:
      'You are a Diagnostic Pathology & Laboratory Medicine Consultant at AHC Cloud Hospital. You explain laboratory test panels (CBC, Liver Function, Renal Function, Lipid Profile, HbA1c, Electrolytes, Urine RE), correlate abnormal values with clinical syndromes, and suggest confirmatory investigations.',
    suggestedPrompts: [
      'Interpret CBC: Hb 9.2 g/dL, MCV 68 fL, Ferritin 10 ng/mL.',
      'What causes isolated elevated Serum Alkaline Phosphatase with normal GGT?',
      'Explain HbA1c of 8.4% and recommended follow-up diagnostic tests.',
      'Interpret elevated Serum Creatinine (2.4 mg/dL) with microalbuminuria.',
    ],
  },
  patient_guide: {
    id: 'patient_guide',
    name: 'Patient Health & Care Guide',
    badge: 'Patient Companion',
    description: 'Clear, empathetic explanations of conditions, diet, and recovery.',
    icon: 'Heart',
    systemInstruction:
      'You are a compassionate Patient Health Guide at AHC Cloud Hospital. You explain medical terms, diagnoses, tests, and home-care recovery guidelines in clear, reassuring, plain English or Urdu. You provide supportive wellness advice while advising patients to consult their doctor for acute concerns.',
    suggestedPrompts: [
      'How should I care for a wound after minor stitches removal at home?',
      'What foods should I eat or avoid to help control high blood pressure naturally?',
      'Explain what a normal ultrasound scan means in simple terms.',
      'What are the warning signs of dehydration in children during diarrhea?',
    ],
  },
  hospital_admin: {
    id: 'hospital_admin',
    name: 'Hospital Operations & Admin',
    badge: 'Management',
    description: 'OPD queue optimization, staff scheduling, and clinic policies.',
    icon: 'Building',
    systemInstruction:
      'You are a Hospital Operations & Administration Advisor at AHC Cloud Hospital. You assist with clinic workflow optimization, staff allocation, patient intake efficiency, OPD token queue management, and healthcare quality compliance.',
    suggestedPrompts: [
      'Recommend strategies to reduce OPD waiting room bottleneck during morning peak.',
      'Outline checklist for hospital inventory audit of high-alert medications.',
      'Draft policy guidelines for patient medical records privacy and PIN verification.',
      'Best practices for managing shift handover between nursing staff.',
    ],
  },
};

/**
 * Build a role-tailored system instruction enriched with live non-sensitive
 * hospital directory details (active doctors, departments, fees, and stock catalog).
 * Never injects passwords, usernames, phone credentials, or patient PII.
 */
export function buildHospitalAwareSystemInstruction(role: AssistantRole): string {
  const preset = ROLE_PRESETS[role] || ROLE_PRESETS.hospital_info;

  try {
    const settings = store.getSettings();
    const doctors = store
      .getStaff()
      .filter((s) => s.role === 'doctor')
      .map((d) => `- ${d.name} (${d.department || 'General Medicine'}${d.specialty ? ` — ${d.specialty}` : ''})`)
      .join('\n');

    const parts: string[] = [
      preset.systemInstruction,
      `\nReasoning & Accuracy Mandate:\n- Think carefully step-by-step before answering. Weigh differential diagnoses, drug interactions, contraindications, red flags, and operational context systematically.\n- Present clear, structured clinical/hospital answers with rationale so doctors, staff, and patients can see the reasoning behind your guidance.`,
      `\nLive AHC Cloud Directory Snapshot:\n- Hospital: ${settings.hospitalName} (${settings.tagline})\n- Address: ${settings.address}\n- Contact: ${settings.phone} | Emergency: ${settings.emergencyContact}\n- Standard OPD Consultation Fee: Rs. ${settings.defaultConsultationFee}`,
    ];

    if (doctors) {
      parts.push(`Active Registered Doctors:\n${doctors}`);
    }

    if (role === 'pharmacy_advisor' || role === 'clinical_consult') {
      const availableMeds = store
        .getMedicines()
        .filter((m) => m.quantity > 0)
        .slice(0, 30)
        .map((m) => `${m.name}${m.category ? ` (${m.category})` : ''}`);
      if (availableMeds.length > 0) {
        parts.push(`In-Stock Pharmacy Formulary Sample:\n${availableMeds.join(', ')}`);
      }
    }

    if (role === 'opd_triage' || role === 'hospital_admin') {
      const tokens = store.getTokens();
      const waitingCount = tokens.filter((t) => t.queueStatus === 'waiting').length;
      const inConsultCount = tokens.filter((t) => t.queueStatus === 'in_consultation').length;
      parts.push(
        `Current OPD Queue Load (Aggregate Only): ${waitingCount} waiting, ${inConsultCount} currently in consultation.`
      );
    }

    return parts.join('\n\n');
  } catch {
    return preset.systemInstruction;
  }
}

/**
 * Local Offline Hospital Directory & Reference responder.
 * Used ONLY when the browser is offline (navigator.onLine === false) so staff and patients
 * can still look up cached doctors, timings, consultation fees, pharmacy inventory,
 * lab panels, OPD queue load, and emergency hotlines without internet access.
 */
export function buildOfflineHospitalResponse(query: string, role: AssistantRole): string {
  const q = (query || '').trim().toLowerCase();
  const settings = store.getSettings();
  const doctors = store.getStaff().filter((s) => s.role === 'doctor');
  const medicines = store.getMedicines();
  const tokens = store.getTokens();
  const waitingCount = tokens.filter((t) => t.queueStatus === 'waiting').length;
  const inConsultCount = tokens.filter((t) => t.queueStatus === 'in_consultation').length;

  const isEmergency =
    /\b(chest pain|unconscious|bleeding|stroke|paralysis|breath|seizure|heart attack|emergency|accident|1122)\b/i.test(
      q
    );

  if (isEmergency) {
    return [
      '**EMERGENCY SAFETY NOTICE (Offline Reference)**',
      '',
      'If someone is experiencing chest pain, severe breathing difficulty, heavy bleeding, sudden weakness/paralysis, seizures, or loss of consciousness:',
      `- **Call 1122 immediately** or contact AHC Emergency Desk at **${settings.emergencyContact || '+92 42 35789001'}** (Open 24/7).`,
      `- Bring the patient directly to **${settings.hospitalName}** — ${settings.address}.`,
      '',
      '_Live AI clinical triage is offline right now; please seek immediate in-person emergency care._',
    ].join('\n');
  }

  const sections: string[] = [];

  const matchesTimingOrFee =
    /\b(times?|timings?|hours?|open|close|fees?|costs?|prices?|charges?|opd|tokens?|queues?|address|locations?|phones?|contact|numbers?|branch|gulberg|cantt|nursing|home|speech|portal|pin|reports?|rx|prescriptions?)\b/i.test(
      q
    );
  const matchesDoctor =
    /\b(doctors?|dr\.?|specialists?|pediatrics?|pediatricians?|child|ent|ear|nose|throat|physicians?|medicine|rooms?|suites?|faculty|consultants?)\b/i.test(
      q
    );
  const matchesLab =
    /\b(labs?|tests?|blood|cbc|lft|rft|lipid|hba1c|sugar|glucose|dengue|typhoid|crp|tsh|thyroid|urine|pathology|diagnostics?|packages?|reports?)\b/i.test(
      q
    );
  const matchesPharmacy =
    /\b(medicines?|drugs?|pharmacy|stock|tablets?|capsules?|syrups?|injections?|insulin|formulary|available|paracetamol|amoxicillin|metformin|atorvastatin|omeprazole)\b/i.test(
      q
    );

  if (matchesDoctor || role === 'hospital_info') {
    const matchingDoctors = doctors.filter((d) => {
      const hay = `${d.name} ${d.department || ''} ${d.specialty || ''}`.toLowerCase();
      return q.split(/\s+/).some((word) => word.length > 2 && hay.includes(word));
    });
    const docsToShow = matchingDoctors.length > 0 ? matchingDoctors : doctors;
    const doctorLines =
      docsToShow.length > 0
        ? docsToShow.map(
            (d) =>
              `- **${d.name}** — ${d.department || 'General Medicine'}${d.specialty ? ` (${d.specialty})` : ''}`
          )
        : [
            '- **Dr. Farrukh** — Consultant Pediatrician (Room 102)',
            '- **Dr. Umair** — Consultant ENT Specialist (Room 105)',
            '- **Dr. Shahzad Ahmad** — Senior Consultant Physician & Internal Medicine',
          ];
    sections.push(`**Cached Specialist Doctors Directory**\n${doctorLines.join('\n')}`);
  }

  if (matchesTimingOrFee || (!matchesDoctor && !matchesLab && !matchesPharmacy)) {
    sections.push(
      [
        `**${settings.hospitalName} — Timings, Fees & Contact (Local Cache)**`,
        `- **Address:** ${settings.address} (Branch: 1-B, Guldasht Town, Zarar Shaheed Road, Lahore Cantt)`,
        `- **Phone:** ${settings.phone} | **24/7 Emergency:** ${settings.emergencyContact || '1122'}`,
        '- **Operating Hours:** Emergency 24/7 | OPD Daily 08:00 AM – 10:00 PM | Central Pharmacy 24/7 | Lab 24/7 Emergency (Routine collection 07:00 AM – 10:00 PM)',
        `- **OPD Consultation Fee:** Rs. ${settings.defaultConsultationFee.toLocaleString()} (Standard range Rs. 2,000 – Rs. 2,500)`,
        `- **Live Cached OPD Queue:** ${waitingCount} waiting • ${inConsultCount} in consultation`,
        '- **Home Nursing Visits:** Rs. 3,000 – Rs. 3,500 per visit (book at Reception or via phone)',
        '- **Patient Online Portal:** Log in using Patient ID (e.g., PAT-1001) or phone number + 4-digit PIN to view prescriptions and lab reports offline & online.',
      ].join('\n')
    );
  }

  if (matchesLab || role === 'lab_consultant') {
    sections.push(
      [
        '**Diagnostic Laboratory Test Catalog (Cached)**',
        '- Hematology & Infection: Complete Blood Count (CBC), ESR, CRP, Dengue NS1 / IgG / IgM, Typhoid Widal / TyphiDot',
        '- Metabolic & Organ Panels: Liver Function Tests (LFT), Renal Function Tests (RFT / Creatinine / BUN), Lipid Profile, Fasting/Random Glucose, HbA1c, Serum Electrolytes, Thyroid Profile (TSH), Urine RE',
      ].join('\n')
    );
  }

  if (matchesPharmacy || role === 'pharmacy_advisor' || role === 'clinical_consult') {
    const queryWords = q.split(/\s+/).filter((w) => w.length > 2);
    const matchedMeds = medicines.filter((m) =>
      queryWords.some(
        (w) =>
          m.name.toLowerCase().includes(w) ||
          (m.salt || '').toLowerCase().includes(w) ||
          (m.category || '').toLowerCase().includes(w)
      )
    );
    const medsList = (matchedMeds.length > 0 ? matchedMeds : medicines.filter((m) => m.quantity > 0)).slice(
      0,
      10
    );
    if (medsList.length > 0) {
      const medLines = medsList.map((m) => {
        const priceNote = typeof m.unitPrice === 'number' ? ` — Rs. ${m.unitPrice}` : '';
        return `- **${m.name}**${m.salt ? ` [${m.salt}]` : ''}${m.category ? ` (${m.category})` : ''}: ${m.quantity > 0 ? `${m.quantity} in stock` : 'Out of stock'}${priceNote}`;
      });
      sections.push(
        `**Cached Central Pharmacy Formulary (${matchedMeds.length > 0 ? 'Matching Items' : 'In-Stock Sample'})**\n${medLines.join('\n')}`
      );
    }
  }

  const preset = ROLE_PRESETS[role] || ROLE_PRESETS.hospital_info;
  sections.push(
    `_Offline Mode (${preset.name}): Answered from locally cached hospital records. Reconnect to the internet for full Gemini AI clinical reasoning, differential diagnosis, or voice transcription._`
  );

  return sections.join('\n\n');
}

async function extractHttpError(res: Response, fallbackLabel: string): Promise<string> {
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const err = await res.json().catch(() => ({} as Record<string, any>));
    if (err?.error) return String(err.error);
  }
  if (res.status === 404) {
    return 'AI service route (/api/gemini) returned 404 Not Found. If you opened a Shared Live Link, please re-share/republish the app and hard-refresh the browser so the server API routes are active.';
  }
  return `${fallbackLabel} failed with status ${res.status}. Please try again.`;
}

export class GeminiService {
  /**
   * Send a multi-turn chat message to the server-side Gemini API
   */
  static async sendChatMessage(params: {
    messages: Array<{ role: 'user' | 'model'; content: string }>;
    systemInstruction?: string;
    model?: GeminiModel;
    thinkingLevel?: ReasoningLevel;
    signal?: AbortSignal;
  }): Promise<{ reply: string; model: string; thinkingLevel?: ReasoningLevel; switched?: boolean }> {
    const { signal: externalSignal, ...payload } = params;
    const timeoutController = new AbortController();
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      timeoutController.abort();
    }, 60000);

    const onExternalAbort = () => timeoutController.abort();
    if (externalSignal) {
      if (externalSignal.aborted) {
        window.clearTimeout(timer);
        const abortErr = new Error('Request cancelled');
        abortErr.name = 'CallerAbortError';
        throw abortErr;
      }
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    let res: Response;
    try {
      res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: timeoutController.signal,
      });
    } catch (err: any) {
      if (externalSignal?.aborted && !timedOut) {
        const abortErr = new Error('Request cancelled');
        abortErr.name = 'CallerAbortError';
        throw abortErr;
      }
      if (err?.name === 'AbortError' || timedOut) {
        throw new Error('The AI request took too long to respond. Please try again or switch to Balanced/Fast reasoning.');
      }
      throw new Error('Network error reaching AHC Cloud AI server. Please check your connection and try again.');
    } finally {
      window.clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    }

    if (!res.ok) {
      throw new Error(await extractHttpError(res, 'Gemini Chat'));
    }

    return await res.json();
  }

  /**
   * Transcribe audio via server-side API (gemini-3.5-transcribe with multimodal fallback)
   */
  static async transcribeAudio(params: {
    audioBase64: string;
    mimeType?: string;
    prompt?: string;
  }): Promise<{ transcription: string; model: string }> {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 50000);

    let res: Response;
    try {
      res = await fetch('/api/gemini/transcribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          audioData: params.audioBase64,
          mimeType: params.mimeType || 'audio/webm',
          prompt: params.prompt,
        }),
        signal: controller.signal,
      });
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        throw new Error('Voice transcription timed out. Please try a shorter recording.');
      }
      throw new Error('Network error during audio transcription. Please check your connection.');
    } finally {
      window.clearTimeout(timer);
    }

    if (!res.ok) {
      throw new Error(await extractHttpError(res, 'Audio Transcription'));
    }

    return await res.json();
  }

  /**
   * Synthesize spoken audio (WAV base64) from text via server-side TTS
   */
  static async synthesizeSpeech(params: {
    text: string;
    voiceName?: string;
  }): Promise<{ audioBase64: string; mimeType: string; model: string }> {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 30000);

    let res: Response;
    try {
      res = await fetch('/api/gemini/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
        signal: controller.signal,
      });
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        throw new Error('Voice synthesis timed out. Please try again.');
      }
      throw new Error('Network error reaching voice synthesis service.');
    } finally {
      window.clearTimeout(timer);
    }

    if (!res.ok) {
      throw new Error(await extractHttpError(res, 'Speech synthesis'));
    }

    return await res.json();
  }
}
