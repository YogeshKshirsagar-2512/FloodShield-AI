import { NextRequest, NextResponse } from 'next/server';
import { getGroqConfig } from '@/lib/ai/groq';
import { classifyRecordForFlood } from '@/lib/data-prep/flood-classifier';
import { CleanedNewsRecord, FloodClassificationLabel } from '@/types/data-prep';

const VALID_LABELS: FloodClassificationLabel[] = [
  'Flood Related',
  'Potentially Flood Related',
  'Other Disaster',
  'General News',
  'Needs Manual Review',
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const records = body?.records as CleanedNewsRecord[] | undefined;

    if (!Array.isArray(records) || records.length === 0) {
      return NextResponse.json(
        { error: 'Expected non-empty records array.' },
        { status: 400 }
      );
    }

    const groqConfig = getGroqConfig();
    if (!groqConfig) {
      const results = records.map(classifyRecordForFlood);
      return NextResponse.json({
        results,
        mode: 'deterministic',
        warning:
          'GROQ_API_KEY not configured on server. Executed deterministic contextual flood screening.',
      });
    }

    // Only send ambiguous or Disaster-category items to Groq; clearly general news stays deterministic
    const targetRecords = records.filter(
      (r) =>
        r.category === 'Disaster' ||
        (r.disaster_type && r.disaster_type !== 'N/A') ||
        /\bflood/i.test(`${r.title} ${r.summary}`)
    );

    const deterministicMap = new Map(
      records.map((r) => [r.id, classifyRecordForFlood(r)])
    );

    if (targetRecords.length > 0) {
      const promptItems = targetRecords.slice(0, 25).map((r) => ({
        id: r.id,
        title: r.title,
        summary: r.summary,
        category: r.category,
        disaster_type: r.disaster_type,
        location: r.location,
      }));

      const res = await fetch(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqConfig.apiKey}`,
          },
          body: JSON.stringify({
            model: groqConfig.model,
            temperature: 0.1,
            max_tokens: 1400,
            response_format: { type: 'json_object' },
            messages: [
              {
                role: 'system',
                content: `You are a flood-news classification analyst.
Classify each article strictly into one of:
"Flood Related", "Potentially Flood Related", "Other Disaster", "General News", "Needs Manual Review".
STRICT RULES:
- Do NOT classify "flood of criticism" or metaphors as Flood Related.
- Do NOT classify "heavy rainfall expected" or standalone "cyclone warning" or "rescue teams deployed" as Flood Related without explicit flood/inundation/waterlogging/overflow evidence.
- Never invent evidence. Quote short supporting phrases from the provided title/summary only.
Output ONLY JSON: {"items": [{"id": "...", "classification": "...", "confidence": 0-100, "evidence": ["..."], "reason": "..."}]}`,
              },
              { role: 'user', content: JSON.stringify(promptItems) },
            ],
          }),
        }
      );

      if (res.ok) {
        const json = await res.json();
        const content = json?.choices?.[0]?.message?.content;
        if (content) {
          try {
            const parsed = JSON.parse(content) as {
              items?: {
                id: string;
                classification: FloodClassificationLabel;
                confidence: number;
                evidence: string[];
                reason: string;
              }[];
            };
            for (const aiItem of parsed.items || []) {
              const existing = deterministicMap.get(aiItem.id);
              if (
                existing &&
                VALID_LABELS.includes(aiItem.classification)
              ) {
                deterministicMap.set(aiItem.id, {
                  ...existing,
                  classification: aiItem.classification,
                  confidence: Math.max(
                    0,
                    Math.min(100, Number(aiItem.confidence) || 75)
                  ),
                  evidence:
                    Array.isArray(aiItem.evidence) && aiItem.evidence.length > 0
                      ? aiItem.evidence
                      : existing.evidence,
                  reason: aiItem.reason || existing.reason,
                  classifiedBy: 'groq',
                });
              }
            }
          } catch {
            // Keep deterministic results on malformed JSON
          }
        }
      }
    }

    return NextResponse.json({
      results: records.map((r) => deterministicMap.get(r.id)!),
      mode: 'groq',
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Classification failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
