import { NormalizedFloodEvent } from '@/types/event';
import { AlertLanguage, GeneratedAlert } from '@/types/alert';
import { AlertFrequencyRules } from '@/types/settings';
import { generateFallbackAlert } from './fallback';
import { generateAlertWithGroq, getGroqConfig } from './groq';

export interface AlertGenerationResult {
  alert: GeneratedAlert;
  mode: 'groq' | 'fallback';
  warning?: string;
}

/**
 * Modular AI provider abstraction.
 * Uses Groq when configured and selected; otherwise falls back cleanly to
 * the deterministic rule-based demo generator. Can be extended with OpenAI/Claude providers.
 */
export async function generateAlertWithProvider(params: {
  event: NormalizedFloodEvent;
  language: AlertLanguage;
  preferredProvider?: 'groq' | 'fallback';
  frequencyRules?: AlertFrequencyRules;
}): Promise<AlertGenerationResult> {
  const { event, language, preferredProvider = 'groq', frequencyRules } = params;
  const groqConfig = getGroqConfig();

  if (preferredProvider === 'groq' && groqConfig) {
    try {
      const alert = await generateAlertWithGroq(event, language, frequencyRules);
      return { alert, mode: 'groq' };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Groq generation failed';
      const fallbackAlert = generateFallbackAlert(event, language, frequencyRules);
      return {
        alert: fallbackAlert,
        mode: 'fallback',
        warning: `Groq unavailable (${message}). Automatically switched to Rule-Based Demo Fallback.`,
      };
    }
  }

  const fallbackAlert = generateFallbackAlert(event, language, frequencyRules);
  return {
    alert: fallbackAlert,
    mode: 'fallback',
    warning:
      preferredProvider === 'groq' && !groqConfig
        ? 'GROQ_API_KEY not configured on server. Running in Rule-Based Demo Fallback mode.'
        : undefined,
  };
}
