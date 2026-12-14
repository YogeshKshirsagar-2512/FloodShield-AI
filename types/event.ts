export type SeverityLevel = 'Low' | 'Moderate' | 'High' | 'Severe';

export type EventStatus =
  | 'Simulated Active'
  | 'Monitoring (Simulated)'
  | 'Alert Generated (Simulated)'
  | 'Resolved (Simulated)';

export type SourceOrigin =
  | 'Demo Dataset (Synthetic)'
  | 'Uploaded CSV Dataset'
  | 'Simulated Source Monitor';

export interface RawDatasetRecord {
  eventId: string;
  disasterType: string;
  country: string;
  state: string;
  district: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  eventDate: string;
  rainfallMm: number | null;
  riverLevelM: number | null;
  floodSeverity: string;
  description: string;
  affectedPopulation: number | null;
  sourceName: string;
  sourceUrl: string;
  sourceQuality: string;
  lastUpdated: string;
}

export interface RiskFactorBreakdown {
  factor: string;
  points: number;
  maxPoints: number;
  detail: string;
  isMissing: boolean;
}

export interface NormalizedFloodEvent {
  id: string;
  eventId: string;
  disasterType: string;
  country: string;
  state: string;
  district: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  eventDate: string;
  detectedAt: string;
  rainfallMm: number | null;
  riverLevelM: number | null;
  reportedSeverity: string;
  description: string;
  affectedPopulation: number | null;
  sourceName: string;
  sourceUrl: string;
  sourceQuality: string;
  lastUpdated: string;
  riskScore: number;
  severity: SeverityLevel;
  scoreBreakdown: RiskFactorBreakdown[];
  missingFields: string[];
  estimatedFromIncompleteData: boolean;
  status: EventStatus;
  sourceOrigin: SourceOrigin;
  isSynthetic: boolean;
  isVerifiedOperational: boolean;
  potentiallyAffectedAreas: string[];
}

export interface ExcludedRecordInfo {
  rowIndex: number;
  eventId: string;
  disasterType: string;
  location: string;
  reason: 'Non-Flood Disaster' | 'Invalid / Incomplete' | 'Duplicate Record';
  detail: string;
}

export interface DatasetColumnMapping {
  eventId: string;
  disasterType: string;
  country: string;
  state: string;
  district: string;
  location: string;
  latitude: string;
  longitude: string;
  eventDate: string;
  rainfallMm: string;
  riverLevelM: string;
  floodSeverity: string;
  description: string;
  affectedPopulation: string;
  sourceName: string;
  sourceUrl: string;
  sourceQuality: string;
  lastUpdated: string;
}

export interface DatasetImportSummary {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  importedAt: string;
  totalRows: number;
  floodRows: number;
  filteredOutNonFlood: number;
  invalidRows: number;
  duplicateRows: number;
  excludedRecords: ExcludedRecordInfo[];
  columnMapping: DatasetColumnMapping;
  status: 'Success' | 'Partial' | 'Failed';
}
