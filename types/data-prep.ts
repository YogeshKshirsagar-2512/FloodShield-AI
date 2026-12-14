export type PrepStageId =
  | 'raw'
  | 'quality'
  | 'cleaning'
  | 'duplicates'
  | 'shortlisting'
  | 'validation'
  | 'ai-ready';

export type PrepStageStatus =
  | 'Pending'
  | 'In Progress'
  | 'Completed'
  | 'Needs Review'
  | 'Failed';

export type OverallWorkflowStatus =
  | 'Not Started'
  | 'Processing'
  | 'Completed'
  | 'Needs Review';

export interface RawNewsRecord {
  rowIndex: number;
  source: string;
  source_tier: string;
  title: string;
  summary: string;
  link: string;
  published_time: string;
  scraped_time: string;
  category: string;
  disaster_type: string;
  location: string;
}

export interface RawDatasetMetadata {
  datasetName: string;
  fileFormat: string;
  totalRecords: number;
  columnCount: number;
  columns: string[];
  sourceDistribution: { source: string; count: number }[];
  categoryDistribution: { category: string; count: number }[];
  dateRange: { earliest: string; latest: string };
  importedAt: string;
}

export interface MissingValueColumnReport {
  column: string;
  totalRecords: number;
  missingCount: number;
  missingPercentage: number;
  placeholderCount: number;
  status: 'Complete' | 'Needs Attention' | 'High Missing Rate';
}

export type DataQualityIssueCategory =
  | 'missing_values'
  | 'invalid_formats'
  | 'duplicate_records'
  | 'incomplete_descriptions'
  | 'missing_location'
  | 'missing_disaster_type'
  | 'invalid_dates';

export interface QualityIssueBucket {
  category: DataQualityIssueCategory;
  label: string;
  description: string;
  issueCount: number;
  affectedRowIndices: number[];
}

export interface DataQualityProfile {
  totalRecordsChecked: number;
  recordsWithMissingFields: number;
  recordsWithoutIssues: number;
  totalDetectedIssues: number;
  columnReports: MissingValueColumnReport[];
  issueBuckets: QualityIssueBucket[];
}

export interface CleanedNewsRecord {
  id: string;
  rowIndex: number;
  source: string;
  source_tier: string;
  published_time: string;
  original_published_time: string;
  date: string;
  hour: number | null;
  category: string;
  disaster_type: string;
  location: string;
  title: string;
  summary: string;
  link: string;
  scraped_time: string;
  originalLocationEmpty: boolean;
  originalDisasterTypeEmpty: boolean;
  hasMissingSummary: boolean;
  hasInvalidUrl: boolean;
  hasInvalidDate: boolean;
  validationNotes: string[];
}

export interface ComparisonIndicatorRow {
  indicator: string;
  rawValue: string | number;
  scriptCleanedValue: string | number;
  suppliedCleanedValue: string | number;
}

export interface UnreconciledRecord {
  rowIndex: number;
  title: string;
  source: string;
  link: string;
  published_time: string;
  category: string;
  status: 'Requires reconciliation';
}

export interface ReproducibilityReport {
  rawCount: number;
  suppliedCleanCount: number;
  matchingUrls: number;
  absentFromSuppliedCleanCount: number;
  cleanedOnlyUrls: number;
  reRunScriptCount: number;
  scriptMatchesSupplied: boolean;
  explanation: string;
  unreconciledRecords: UnreconciledRecord[];
}

export interface DuplicatePair {
  id: string;
  articleTitle: string;
  source: string;
  originalUrl: string;
  duplicateUrlOrMatch: string;
  reason:
    | 'Duplicate URL'
    | 'Duplicate Source + Normalized Headline'
    | 'Duplicate Article ID';
  primaryRowIndex: number;
  duplicateRowIndex: number;
  confirmedRemoved: boolean;
}

export interface DuplicateDetectionResult {
  totalChecked: number;
  duplicateUrlCount: number;
  duplicateHeadlineCount: number;
  duplicateIdCount: number;
  uniqueRetainedCount: number;
  manualReviewCount: number;
  pairs: DuplicatePair[];
  deduplicatedRecords: CleanedNewsRecord[];
}

export type FloodClassificationLabel =
  | 'Flood Related'
  | 'Potentially Flood Related'
  | 'Other Disaster'
  | 'General News'
  | 'Needs Manual Review';

export interface ClassifiedNewsRecord {
  id: string;
  record: CleanedNewsRecord;
  classification: FloodClassificationLabel;
  confidence: number;
  evidence: string[];
  reason: string;
  reviewStatus: 'Auto-Classified' | 'Manually Reviewed' | 'Pending Review';
  reviewerNote?: string;
  classifiedBy: 'deterministic' | 'groq';
}

export type ValidationStatus =
  | 'Valid'
  | 'Needs Review'
  | 'Rejected'
  | 'Ready for AI';

export interface ValidationCheckResult {
  check: string;
  passed: boolean;
  detail: string;
}

export interface ValidatedPrepRecord {
  id: string;
  classified: ClassifiedNewsRecord;
  validationStatus: ValidationStatus;
  checks: ValidationCheckResult[];
  missingEssentialFields: string[];
}

export interface AIReadyRecord {
  article_id: string;
  event_id: string;
  source: string;
  source_url: string;
  published_time: string;
  title: string;
  summary: string;
  original_location: string;
  normalized_location: string;
  disaster_type: string;
  flood_classification: FloodClassificationLabel;
  classification_confidence: number;
  classification_evidence: string[];
  validation_status: ValidationStatus;
  review_status: string;
  processing_timestamp: string;
}

export interface AIReadySnapshot {
  version: string;
  createdAt: string;
  datasetName: string;
  totalProcessed: number;
  eligibleCount: number;
  reviewQueueCount: number;
  records: AIReadyRecord[];
}

export interface ProcessingLogEntry {
  id: string;
  operation: string;
  timestamp: string;
  inputCount: number;
  outputCount: number;
  status: 'Completed' | 'Needs Review' | 'Warning' | 'Failed';
  issuesFound: number;
  details: string;
  snapshotReport?: Record<string, string | number>;
}
