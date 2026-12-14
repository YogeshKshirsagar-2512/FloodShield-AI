import {
  ExcludedRecordInfo,
  NormalizedFloodEvent,
  RawDatasetRecord,
  SourceOrigin,
} from '@/types/event';
import { RiskThresholds, RiskWeights } from '@/types/settings';
import {
  calculateSimulatedRiskScore,
  DEFAULT_RISK_THRESHOLDS,
  DEFAULT_RISK_WEIGHTS,
} from '@/lib/risk/risk-scoring';
import { evaluateFloodRelevance } from './flood-filter';
import { buildDedupeKey, checkDuplicateRecord } from './deduplicator';

export interface ProcessPipelineOptions {
  sourceOrigin: SourceOrigin;
  isSynthetic: boolean;
  isVerifiedOperational?: boolean;
  existingEvents?: NormalizedFloodEvent[];
  thresholds?: RiskThresholds;
  weights?: RiskWeights;
}

export interface ProcessPipelineOutput {
  normalizedEvents: NormalizedFloodEvent[];
  excludedRecords: ExcludedRecordInfo[];
  stats: {
    totalInput: number;
    floodAccepted: number;
    filteredOutNonFlood: number;
    invalidRows: number;
    duplicateRows: number;
  };
}

function normalizeDateString(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }
  // Support YYYY or DD/MM/YYYY
  const ddmmyyyy = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (ddmmyyyy) {
    const [, d, m, y] = ddmmyyyy;
    const dt = new Date(`${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}T06:00:00Z`);
    if (!Number.isNaN(dt.getTime())) return dt.toISOString();
  }
  return trimmed;
}

function cleanText(val: string | undefined, fallback = ''): string {
  const s = (val || '').replace(/\s+/g, ' ').trim();
  return s || fallback;
}

export function processRecordsPipeline(
  records: RawDatasetRecord[],
  options: ProcessPipelineOptions
): ProcessPipelineOutput {
  const seenEventIds = new Set<string>();
  const seenKeys = new Set<string>();

  if (options.existingEvents) {
    for (const ev of options.existingEvents) {
      if (ev.eventId) seenEventIds.add(ev.eventId.trim().toLowerCase());
      seenKeys.add(
        buildDedupeKey({
          eventId: ev.eventId,
          disasterType: ev.disasterType,
          country: ev.country,
          state: ev.state,
          district: ev.district,
          location: ev.location,
          latitude: ev.latitude,
          longitude: ev.longitude,
          eventDate: ev.eventDate,
          rainfallMm: ev.rainfallMm,
          riverLevelM: ev.riverLevelM,
          floodSeverity: ev.reportedSeverity,
          description: ev.description,
          affectedPopulation: ev.affectedPopulation,
          sourceName: ev.sourceName,
          sourceUrl: ev.sourceUrl,
          sourceQuality: ev.sourceQuality,
          lastUpdated: ev.lastUpdated,
        })
      );
    }
  }

  const normalizedEvents: NormalizedFloodEvent[] = [];
  const excludedRecords: ExcludedRecordInfo[] = [];

  let filteredOutNonFlood = 0;
  let invalidRows = 0;
  let duplicateRows = 0;

  records.forEach((raw, idx) => {
    const rowIndex = idx + 1;
    const location = cleanText(raw.location);
    const district = cleanText(raw.district);
    const state = cleanText(raw.state);
    const country = cleanText(raw.country, 'India');
    const description = cleanText(raw.description);
    const disasterType = cleanText(raw.disasterType, 'Unspecified');
    const eventId = cleanText(raw.eventId, `SIM-REC-${rowIndex}`);

    // Basic validity check: must have at least a location/district/state AND either disasterType or description
    if ((!location && !district && !state) || (!description && disasterType === 'Unspecified')) {
      invalidRows++;
      excludedRecords.push({
        rowIndex,
        eventId,
        disasterType,
        location: location || district || state || 'Unknown',
        reason: 'Invalid / Incomplete',
        detail: 'Missing both location identifiers (location/district/state) or event description/type.',
      });
      return;
    }

    const normalizedRaw: RawDatasetRecord = {
      ...raw,
      eventId,
      disasterType,
      country,
      state: state || 'Unspecified State',
      district: district || location || 'Unspecified District',
      location: location || district || state,
      eventDate: normalizeDateString(raw.eventDate) || '2026-12-14T15:00:00.000Z',
      description:
        description ||
        `Simulated ${disasterType} event recorded at ${location || district || state}.`,
      sourceName: cleanText(raw.sourceName, options.sourceOrigin),
      sourceUrl: cleanText(raw.sourceUrl),
      sourceQuality: cleanText(raw.sourceQuality, 'Demonstration / Unverified'),
      lastUpdated: normalizeDateString(raw.lastUpdated) || '2026-12-14T15:00:00.000Z',
    };

    // Flood-specific filter
    const floodCheck = evaluateFloodRelevance(normalizedRaw);
    if (!floodCheck.isFlood) {
      filteredOutNonFlood++;
      excludedRecords.push({
        rowIndex,
        eventId: normalizedRaw.eventId,
        disasterType: normalizedRaw.disasterType,
        location: normalizedRaw.location,
        reason: 'Non-Flood Disaster',
        detail: floodCheck.reason,
      });
      return;
    }

    // Deduplication
    const dedupeCheck = checkDuplicateRecord(normalizedRaw, seenEventIds, seenKeys);
    if (dedupeCheck.isDuplicate) {
      duplicateRows++;
      excludedRecords.push({
        rowIndex,
        eventId: normalizedRaw.eventId,
        disasterType: normalizedRaw.disasterType,
        location: normalizedRaw.location,
        reason: 'Duplicate Record',
        detail: dedupeCheck.reason,
      });
      return;
    }

    // Risk scoring
    const riskResult = calculateSimulatedRiskScore(
      normalizedRaw,
      options.thresholds || DEFAULT_RISK_THRESHOLDS,
      options.weights || DEFAULT_RISK_WEIGHTS
    );

    const areas: string[] = [];
    if (normalizedRaw.location) areas.push(normalizedRaw.location);
    if (
      normalizedRaw.district &&
      normalizedRaw.district.toLowerCase() !== normalizedRaw.location.toLowerCase()
    ) {
      areas.push(`${normalizedRaw.district} District`);
    }

    normalizedEvents.push({
      id: `evt-${normalizedRaw.eventId.toLowerCase().replace(/[^a-z0-9-_]/g, '')}-${rowIndex}`,
      eventId: normalizedRaw.eventId,
      disasterType: normalizedRaw.disasterType,
      country: normalizedRaw.country,
      state: normalizedRaw.state,
      district: normalizedRaw.district,
      location: normalizedRaw.location,
      latitude: normalizedRaw.latitude,
      longitude: normalizedRaw.longitude,
      eventDate: normalizedRaw.eventDate,
      detectedAt: normalizedRaw.lastUpdated,
      rainfallMm: normalizedRaw.rainfallMm,
      riverLevelM: normalizedRaw.riverLevelM,
      reportedSeverity: normalizedRaw.floodSeverity,
      description: normalizedRaw.description,
      affectedPopulation: normalizedRaw.affectedPopulation,
      sourceName: normalizedRaw.sourceName,
      sourceUrl: normalizedRaw.sourceUrl,
      sourceQuality: normalizedRaw.sourceQuality,
      lastUpdated: normalizedRaw.lastUpdated,
      riskScore: riskResult.riskScore,
      severity: riskResult.severity,
      scoreBreakdown: riskResult.breakdown,
      missingFields: riskResult.missingFields,
      estimatedFromIncompleteData: riskResult.estimatedFromIncompleteData,
      status: 'Simulated Active',
      sourceOrigin: options.sourceOrigin,
      isSynthetic: options.isSynthetic,
      isVerifiedOperational: options.isVerifiedOperational ?? false,
      potentiallyAffectedAreas: areas,
    });
  });

  return {
    normalizedEvents,
    excludedRecords,
    stats: {
      totalInput: records.length,
      floodAccepted: normalizedEvents.length,
      filteredOutNonFlood,
      invalidRows,
      duplicateRows,
    },
  };
}
