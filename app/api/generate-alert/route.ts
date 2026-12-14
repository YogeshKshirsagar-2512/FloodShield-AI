import { NextRequest, NextResponse } from 'next/server';
import { NormalizedFloodEvent } from '@/types/event';
import { AlertLanguage } from '@/types/alert';
import { AlertFrequencyRules } from '@/types/settings';
import { generateAlertWithProvider } from '@/lib/ai/provider';
import { getGroqConfig } from '@/lib/ai/groq';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const event = body?.event as NormalizedFloodEvent | undefined;
    const language = (body?.language as AlertLanguage) || 'en';
    const preferredProvider =
      (body?.preferredProvider as 'groq' | 'fallback') || 'groq';
    const frequencyRules = body?.frequencyRules as
      | AlertFrequencyRules
      | undefined;

    if (!event || !event.eventId || !event.location) {
      return NextResponse.json(
        { error: 'Valid normalized flood event payload is required.' },
        { status: 400 }
      );
    }

    const result = await generateAlertWithProvider({
      event,
      language,
      preferredProvider,
      frequencyRules,
    });

    const groqConfigured = Boolean(getGroqConfig());

    return NextResponse.json({
      alert: result.alert,
      mode: result.mode,
      warning: result.warning ?? null,
      groqConfigured,
      simulationDisclaimer:
        'SIMULATION MODE – NOT FOR REAL EMERGENCY USE. Generated output is for academic demonstration only.',
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unexpected alert generation error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
