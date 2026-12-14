import { RawDatasetRecord } from '@/types/event';

const FLOOD_POSITIVE_KEYWORDS = [
  'flood',
  'flooding',
  'flash flood',
  'riverine flood',
  'coastal flood',
  'urban flood',
  'monsoon flood',
  'inundation',
  'inundated',
  'waterlogging',
  'waterlogged',
  'deluge',
  'dam overflow',
  'embankment breach',
  'river overflow',
  'cloudburst',
  'submerged',
  'overflowing river',
];

const NON_FLOOD_EXCLUSION_KEYWORDS = [
  'earthquake',
  'seismic',
  'wildfire',
  'forest fire',
  'bushfire',
  'drought',
  'heatwave',
  'heat wave',
  'volcano',
  'volcanic',
  'tsunami',
  'tornado',
  'cold wave',
  'epidemic',
  'pandemic',
  'industrial accident',
];

export interface FloodFilterDecision {
  isFlood: boolean;
  reason: string;
  matchedKeywords: string[];
}

export function evaluateFloodRelevance(record: RawDatasetRecord): FloodFilterDecision {
  const typeText = (record.disasterType || '').trim().toLowerCase();
  const descText = (record.description || '').trim().toLowerCase();
  const combined = `${typeText} ${descText}`;

  const matchedPositive = FLOOD_POSITIVE_KEYWORDS.filter((kw) =>
    combined.includes(kw)
  );

  // If disaster type explicitly names a non-flood hazard and there is NO flood keyword
  const matchedExclusion = NON_FLOOD_EXCLUSION_KEYWORDS.filter((kw) =>
    typeText.includes(kw)
  );

  if (matchedExclusion.length > 0 && matchedPositive.length === 0) {
    return {
      isFlood: false,
      reason: `Excluded non-flood disaster type ("${record.disasterType || matchedExclusion[0]}")`,
      matchedKeywords: [],
    };
  }

  if (matchedPositive.length > 0) {
    return {
      isFlood: true,
      reason: `Identified flood-related terms: ${matchedPositive.slice(0, 3).join(', ')}`,
      matchedKeywords: matchedPositive,
    };
  }

  // Check if description contains an excluded non-flood disaster
  const descExclusion = NON_FLOOD_EXCLUSION_KEYWORDS.filter((kw) =>
    descText.includes(kw)
  );
  if (descExclusion.length > 0) {
    return {
      isFlood: false,
      reason: `Excluded non-flood record referencing "${descExclusion[0]}" with no flood indicators`,
      matchedKeywords: [],
    };
  }

  return {
    isFlood: false,
    reason: `No flood-related disaster type or description indicators found (type: "${record.disasterType || 'unspecified'}")`,
    matchedKeywords: [],
  };
}
