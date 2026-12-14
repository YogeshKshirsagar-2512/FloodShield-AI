import {
  ClassifiedNewsRecord,
  CleanedNewsRecord,
  FloodClassificationLabel,
} from '@/types/data-prep';

const EXPLICIT_FLOOD_PHRASES = [
  'flash flood',
  'flash floods',
  'urban flooding',
  'urban flood',
  'river overflow',
  'overflowing river',
  'rising river levels',
  'flood inundation',
  'inundated',
  'waterlogging',
  'waterlogged',
  'dam overflow',
  'dam breach',
  'embankment breach',
  'flood rescue',
  'flood evacuation',
  'flood-affected',
  'flood affected',
  'flood displacement',
  'heavy rainfall causing flooding',
  'flooded streets',
  'flooded homes',
  'flood situation',
  'monsoon flood',
  'riverine flood',
];

const NON_FLOOD_METAPHOR_OR_FORECAST_PATTERNS = [
  /flood of criticism/i,
  /flood of complaints/i,
  /flood of protests/i,
  /flood of applications/i,
  /flooded with calls/i,
  /heavy rainfall expected/i,
  /rains forecast/i,
  /light rainfall/i,
];

function extractEvidenceSnippets(text: string, terms: string[]): string[] {
  const lower = text.toLowerCase();
  const hits: string[] = [];
  for (const term of terms) {
    if (lower.includes(term)) {
      hits.push(`Matched "${term}"`);
    }
  }
  return Array.from(new Set(hits));
}

export function classifyRecordForFlood(
  record: CleanedNewsRecord
): ClassifiedNewsRecord {
  const combined = `${record.title} ${record.summary}`.trim();
  const lower = combined.toLowerCase();
  const dtype = record.disaster_type.trim();
  const cat = record.category.trim();

  // Check for metaphors / forecast-only phrases first
  const hasMetaphorOrForecastOnly = NON_FLOOD_METAPHOR_OR_FORECAST_PATTERNS.some(
    (rx) => rx.test(combined)
  );

  // 1. Explicit disaster_type === Flood
  if (dtype.toLowerCase() === 'flood' && !hasMetaphorOrForecastOnly) {
    const phraseHits = extractEvidenceSnippets(combined, [
      ...EXPLICIT_FLOOD_PHRASES,
      'flood',
      'flooding',
    ]);
    return {
      id: record.id,
      record,
      classification: 'Flood Related',
      confidence: phraseHits.length > 0 ? 92 : 85,
      evidence:
        phraseHits.length > 0
          ? phraseHits
          : [`Explicit disaster_type = "${dtype}"`],
      reason:
        'Explicit Flood disaster type paired with non-metaphorical disaster context.',
      reviewStatus: 'Auto-Classified',
      classifiedBy: 'deterministic',
    };
  }

  // 2. Explicit contextual flood phrases in title or summary
  const strongHits = extractEvidenceSnippets(combined, EXPLICIT_FLOOD_PHRASES);
  if (strongHits.length > 0 && !hasMetaphorOrForecastOnly) {
    return {
      id: record.id,
      record,
      classification: 'Flood Related',
      confidence: Math.min(95, 78 + strongHits.length * 6),
      evidence: strongHits,
      reason:
        'Title/summary contains explicit flood event or flood-impact terminology.',
      reviewStatus: 'Auto-Classified',
      classifiedBy: 'deterministic',
    };
  }

  // Standalone word "flood" or "flooding" without metaphor
  const standaloneFloodWord = /\b(flood|floods|flooding)\b/i.test(lower);
  if (standaloneFloodWord && !hasMetaphorOrForecastOnly) {
    return {
      id: record.id,
      record,
      classification: 'Potentially Flood Related',
      confidence: 62,
      evidence: ['Standalone flood mention in article text'],
      reason:
        'Contains flood term without explicit impact detail; queued for analyst review.',
      reviewStatus: 'Pending Review',
      classifiedBy: 'deterministic',
    };
  }

  // 3. Other Disaster (Cyclone, Earthquake, Fire, Collapse, Drought/Heat, or category === Disaster)
  const isOtherDisasterType =
    dtype !== '' &&
    dtype !== 'N/A' &&
    dtype.toLowerCase() !== 'flood';

  if (cat === 'Disaster' || isOtherDisasterType) {
    const typeLabel =
      dtype && dtype !== 'N/A' ? dtype : 'Unspecified disaster category';
    return {
      id: record.id,
      record,
      classification: 'Other Disaster',
      confidence: 88,
      evidence: [`Category: "${cat}"`, `Disaster type: "${typeLabel}"`],
      reason: `Classified under non-flood disaster (${typeLabel}). Cyclone warnings, rain forecasts, or standalone rescue deployments are not assumed to be active floods.`,
      reviewStatus: 'Auto-Classified',
      classifiedBy: 'deterministic',
    };
  }

  // 4. General News (Politics, Crime, Economy, Sports, International, Other)
  return {
    id: record.id,
    record,
    classification: 'General News',
    confidence: 94,
    evidence: [`Category: "${cat}"`],
    reason: 'Non-disaster news article; excluded from flood-specific AI pipeline.',
    reviewStatus: 'Auto-Classified',
    classifiedBy: 'deterministic',
  };
}

export function classifyDatasetForFloods(
  records: CleanedNewsRecord[]
): ClassifiedNewsRecord[] {
  return records.map(classifyRecordForFlood);
}

export function summarizeFloodClassification(
  classified: ClassifiedNewsRecord[]
): Record<FloodClassificationLabel, number> {
  const counts: Record<FloodClassificationLabel, number> = {
    'Flood Related': 0,
    'Potentially Flood Related': 0,
    'Other Disaster': 0,
    'General News': 0,
    'Needs Manual Review': 0,
  };
  for (const item of classified) {
    counts[item.classification] = (counts[item.classification] || 0) + 1;
  }
  return counts;
}
