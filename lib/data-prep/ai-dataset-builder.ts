import {
  AIReadyRecord,
  AIReadySnapshot,
  ValidatedPrepRecord,
} from '@/types/data-prep';
import { NormalizedFloodEvent } from '@/types/event';
import { calculateSimulatedRiskScore } from '@/lib/risk/risk-scoring';

export function buildAIReadySnapshot(params: {
  validatedRecords: ValidatedPrepRecord[];
  totalProcessed: number;
  datasetName: string;
  previousSnapshotsCount: number;
}): AIReadySnapshot {
  const nowIso = new Date().toISOString();
  const eligible = params.validatedRecords.filter(
    (v) => v.validationStatus === 'Ready for AI'
  );
  const reviewQueue = params.validatedRecords.filter(
    (v) => v.validationStatus === 'Needs Review'
  );

  const records: AIReadyRecord[] = eligible.map((v, idx) => {
    const rec = v.classified.record;
    return {
      article_id: rec.id,
      event_id: `NEWS-FLOOD-${rec.id.toUpperCase()}-${idx + 1}`,
      source: rec.source,
      source_url: rec.link,
      published_time: rec.published_time,
      title: rec.title,
      summary: rec.summary || '(Summary not provided in source RSS)',
      original_location: rec.originalLocationEmpty ? '' : rec.location,
      normalized_location: rec.location,
      disaster_type:
        rec.disaster_type === 'N/A' ? 'Flood (Classified)' : rec.disaster_type,
      flood_classification: v.classified.classification,
      classification_confidence: v.classified.confidence,
      classification_evidence: v.classified.evidence,
      validation_status: v.validationStatus,
      review_status: v.classified.reviewStatus,
      processing_timestamp: nowIso,
    };
  });

  return {
    version: `v${params.previousSnapshotsCount + 1}.0`,
    createdAt: nowIso,
    datasetName: params.datasetName,
    totalProcessed: params.totalProcessed,
    eligibleCount: records.length,
    reviewQueueCount: reviewQueue.length,
    records,
  };
}

export function aiReadyRecordsToNormalizedEvents(
  records: AIReadyRecord[]
): NormalizedFloodEvent[] {
  return records.map((r) => {
    const risk = calculateSimulatedRiskScore({
      eventId: r.event_id,
      disasterType: r.disaster_type,
      country: 'India',
      state: 'From News Source',
      district: r.normalized_location,
      location: r.normalized_location,
      latitude: null,
      longitude: null,
      eventDate: r.published_time,
      rainfallMm: null,
      riverLevelM: null,
      floodSeverity: '',
      description: `${r.title}. ${r.summary}`,
      affectedPopulation: null,
      sourceName: r.source,
      sourceUrl: r.source_url,
      sourceQuality: `${r.flood_classification} (${r.classification_confidence}% confidence)`,
      lastUpdated: r.processing_timestamp,
    });

    return {
      id: `ai-ready-${r.article_id}`,
      eventId: r.event_id,
      disasterType: r.disaster_type,
      country: 'India',
      state: 'News Intake',
      district: r.normalized_location,
      location: r.normalized_location,
      latitude: null,
      longitude: null,
      eventDate: r.published_time,
      detectedAt: r.published_time,
      rainfallMm: null,
      riverLevelM: null,
      reportedSeverity: 'Unverified News',
      description: `${r.title}${r.summary ? ` — ${r.summary}` : ''}`,
      affectedPopulation: null,
      sourceName: r.source,
      sourceUrl: r.source_url,
      sourceQuality: `${r.review_status} · ${r.classification_confidence}% confidence`,
      lastUpdated: r.processing_timestamp,
      riskScore: risk.riskScore,
      severity: risk.severity,
      scoreBreakdown: risk.breakdown,
      missingFields: risk.missingFields,
      estimatedFromIncompleteData: true,
      status: 'Simulated Active',
      sourceOrigin: 'Uploaded CSV Dataset',
      isSynthetic: false,
      isVerifiedOperational: false,
      potentiallyAffectedAreas:
        r.normalized_location && r.normalized_location !== 'Unknown'
          ? [r.normalized_location]
          : [],
    };
  });
}

export function aiReadySnapshotToCSV(records: AIReadyRecord[]): string {
  const headers = [
    'article_id',
    'event_id',
    'source',
    'source_url',
    'published_time',
    'title',
    'summary',
    'original_location',
    'normalized_location',
    'disaster_type',
    'flood_classification',
    'classification_confidence',
    'classification_evidence',
    'validation_status',
    'review_status',
    'processing_timestamp',
  ];

  const escapeCell = (val: string | number) => {
    const s = String(val ?? '');
    if (/[",\n\r]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const lines = [headers.join(',')];
  for (const r of records) {
    lines.push(
      [
        r.article_id,
        r.event_id,
        r.source,
        r.source_url,
        r.published_time,
        r.title,
        r.summary,
        r.original_location,
        r.normalized_location,
        r.disaster_type,
        r.flood_classification,
        r.classification_confidence,
        r.classification_evidence.join('; '),
        r.validation_status,
        r.review_status,
        r.processing_timestamp,
      ]
        .map(escapeCell)
        .join(',')
    );
  }
  return lines.join('\n');
}
