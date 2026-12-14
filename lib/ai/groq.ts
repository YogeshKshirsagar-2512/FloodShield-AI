import { NormalizedFloodEvent } from '@/types/event';
import { AlertLanguage, GeneratedAlert } from '@/types/alert';
import { AlertFrequencyRules } from '@/types/settings';
import { computeNextSimulatedUpdate } from '@/lib/alerts/alert-frequency';
import {
  buildHindiTemplateTranslation,
  buildMarathiTemplateTranslation,
  formatAlertMessageText,
} from './fallback';

export interface GroqConfig {
  apiKey: string;
  model: string;
}

export function getGroqConfig(): GroqConfig | null {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) return null;
  const model = process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile';
  return { apiKey, model };
}

interface GroqStructuredResponse {
  title?: string;
  summary?: string;
  precautionaryInstructions?: string[];
  activitiesToAvoid?: string[];
  recommendedNextSteps?: string[];
  missingInfoNotice?: string;
  hindiTranslation?: string;
  marathiTranslation?: string;
}

export async function generateAlertWithGroq(
  event: NormalizedFloodEvent,
  language: AlertLanguage,
  frequencyRules?: AlertFrequencyRules
): Promise<GeneratedAlert> {
  const config = getGroqConfig();
  if (!config) {
    throw new Error('GROQ_API_KEY is not configured on the server.');
  }

  const now = new Date();
  const nextSchedule = computeNextSimulatedUpdate(event.severity, frequencyRules, now);

  const systemPrompt = `You are FloodShield AI's constrained disaster-simulation analyst.
STRICT RULES:
1. This is an ACADEMIC SIMULATION, NOT an official emergency warning.
2. Use ONLY the facts provided in the JSON input.
3. NEVER invent rainfall measurements, river water levels, casualties, affected population counts, emergency phone numbers, or fake government announcements.
4. NEVER claim a flood is operationally confirmed unless isVerifiedOperational is true.
5. NEVER present generated precautions as official government instructions; frame them as general preparedness advice.
6. If rainfallMm, riverLevelM, affectedPopulation, or sourceUrl is missing/null, explicitly state that those data points are incomplete/unavailable.
7. Output ONLY valid JSON matching this schema:
{
  "title": "string starting with SIMULATED ...",
  "summary": "2-3 sentence factual simulation summary using only supplied fields",
  "precautionaryInstructions": ["3-5 general safety tips"],
  "activitiesToAvoid": ["2-4 activities to avoid"],
  "recommendedNextSteps": ["2-3 general next steps"],
  "missingInfoNotice": "explicit statement of what input fields are missing or complete",
  "hindiTranslation": "concise Hindi translation of the simulated alert including the disclaimer that it is a simulation and not an official warning",
  "marathiTranslation": "concise Marathi translation of the simulated alert including the disclaimer that it is a simulation and not an official warning"
}`;

  const userPayload = {
    eventId: event.eventId,
    disasterType: event.disasterType,
    location: event.location,
    district: event.district,
    state: event.state,
    country: event.country,
    detectedAt: event.detectedAt,
    rainfallMm: event.rainfallMm,
    riverLevelM: event.riverLevelM,
    affectedPopulation: event.affectedPopulation,
    simulatedSeverity: event.severity,
    simulatedRiskScore: event.riskScore,
    estimatedFromIncompleteData: event.estimatedFromIncompleteData,
    missingFields: event.missingFields,
    description: event.description,
    sourceName: event.sourceName,
    sourceUrl: event.sourceUrl || 'Not provided',
    isSynthetic: event.isSynthetic,
    isVerifiedOperational: event.isVerifiedOperational,
    nextUpdateInterval: nextSchedule.intervalLabel,
  };

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.2,
      max_tokens: 1400,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: JSON.stringify(userPayload) },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Groq API error (${response.status}): ${errText.slice(0, 200)}`);
  }

  const json = await response.json();
  const content: string | undefined = json?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Groq API returned an empty completion.');
  }

  let parsed: GroqStructuredResponse;
  try {
    parsed = JSON.parse(content) as GroqStructuredResponse;
  } catch {
    throw new Error('Groq API returned non-JSON content.');
  }

  const rainfallInfo =
    event.rainfallMm !== null
      ? `${event.rainfallMm} mm (from input record)`
      : 'Not reported in source record (unavailable)';

  const riverLevelInfo =
    event.riverLevelM !== null
      ? `${event.riverLevelM} m (from input record)`
      : 'Not reported in source record (unavailable)';

  const baseAlert: Omit<GeneratedAlert, 'translations' | 'editedBody'> = {
    id: `ALT-GROQ-${Date.now().toString(36).toUpperCase()}`,
    eventId: event.eventId,
    title:
      parsed.title?.trim() ||
      `SIMULATED ${event.severity.toUpperCase()} FLOOD RISK ALERT – ${event.location}`,
    disasterType: event.disasterType,
    affectedLocation: event.location,
    state: event.state,
    district: event.district,
    detectedAt: event.detectedAt,
    severity: event.severity,
    riskScore: event.riskScore,
    summary:
      parsed.summary?.trim() ||
      `Simulated ${event.disasterType} scenario detected for ${event.location}, ${event.district}, ${event.state}.`,
    rainfallInfo,
    riverLevelInfo,
    potentiallyAffectedAreas:
      event.potentiallyAffectedAreas.length > 0
        ? event.potentiallyAffectedAreas
        : [`${event.location} (input location)`],
    precautionaryInstructions:
      Array.isArray(parsed.precautionaryInstructions) &&
      parsed.precautionaryInstructions.length > 0
        ? parsed.precautionaryInstructions
        : [
            'Avoid travelling through flooded roads or low-lying underpasses.',
            'Stay clear of overflowing riverbanks.',
            'Follow verified guidance from local disaster authorities.',
          ],
    activitiesToAvoid:
      Array.isArray(parsed.activitiesToAvoid) && parsed.activitiesToAvoid.length > 0
        ? parsed.activitiesToAvoid
        : ['Driving or walking into floodwaters.', 'Relying on unverified rumors.'],
    recommendedNextSteps:
      Array.isArray(parsed.recommendedNextSteps) &&
      parsed.recommendedNextSteps.length > 0
        ? parsed.recommendedNextSteps
        : ['Cross-check official NDMA/CWC/IMD portals for real-world status.'],
    sourceReferences: [
      {
        name: event.sourceName || 'Demonstration Dataset',
        url: event.sourceUrl || '',
      },
    ],
    missingInfoNotice:
      parsed.missingInfoNotice?.trim() ||
      (event.missingFields.length > 0
        ? `Incomplete source data: Missing ${event.missingFields.join(', ')}.`
        : 'Primary input fields supplied.'),
    lastUpdated: now.toISOString(),
    nextUpdateIntervalLabel: nextSchedule.intervalLabel,
    nextScheduledUpdateAt: nextSchedule.nextScheduledUpdateAt,
    generatedBy: 'groq',
    modelName: config.model,
    language,
    status: 'Ready (Simulated)',
    createdAt: now.toISOString(),
  };

  const enText = formatAlertMessageText(baseAlert);
  const hiFallback = buildHindiTemplateTranslation(baseAlert);
  const mrFallback = buildMarathiTemplateTranslation(baseAlert);

  const translations = {
    en: {
      text: enText,
      isFallbackTranslation: false,
      note: `Generated in English via Groq (${config.model}) using constrained input data.`,
    },
    hi: parsed.hindiTranslation?.trim()
      ? {
          text: parsed.hindiTranslation.trim(),
          isFallbackTranslation: false,
          note: `AI-generated Hindi preview via Groq (${config.model}); verify before any real-world use.`,
        }
      : hiFallback,
    mr: parsed.marathiTranslation?.trim()
      ? {
          text: parsed.marathiTranslation.trim(),
          isFallbackTranslation: false,
          note: `AI-generated Marathi preview via Groq (${config.model}); verify before any real-world use.`,
        }
      : mrFallback,
  };

  return {
    ...baseAlert,
    translations,
    editedBody: translations[language].text,
  };
}
