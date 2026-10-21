export type GeminiModel = 'gemini-3.8-flash' | 'gemini-3.1-flash-lite' | 'gemini-4-argon';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  modelUsed?: string;
}

export type AssistantRole =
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

export class GeminiService {
  /**
   * Send a multi-turn chat message to the server-side Gemini API
   */
  static async sendChatMessage(params: {
    messages: Array<{ role: 'user' | 'model'; content: string }>;
    systemInstruction?: string;
    model?: GeminiModel;
  }): Promise<{ reply: string; model: string; switched?: boolean }> {
    const res = await fetch('/api/gemini/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Gemini Chat failed with status ${res.status}`);
    }

    return await res.json();
  }

  /**
   * Transcribe audio using gemini-3.5-transcribe via server-side API
   */
  static async transcribeAudio(params: {
    audioBase64: string;
    mimeType?: string;
    prompt?: string;
  }): Promise<{ transcription: string; model: string }> {
    const res = await fetch('/api/gemini/transcribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        audioData: params.audioBase64,
        mimeType: params.mimeType || 'audio/webm',
        prompt: params.prompt,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Transcription failed with status ${res.status}`);
    }

    return await res.json();
  }
}
