import {
  AIReadySnapshot,
  ClassifiedNewsRecord,
  CleanedNewsRecord,
  ComparisonIndicatorRow,
  DataQualityProfile,
  DuplicateDetectionResult,
  PrepStageId,
  PrepStageStatus,
  ProcessingLogEntry,
  RawDatasetMetadata,
  RawNewsRecord,
  ReproducibilityReport,
  ValidatedPrepRecord,
} from '@/types/data-prep';

export const DATA_PREP_STORAGE_KEY = 'floodshield_data_prep_state_v1';

export interface DataPrepWorkspaceState {
  activeStage: PrepStageId;
  stageStatuses: Record<PrepStageId, PrepStageStatus>;
  rawRecords: RawNewsRecord[];
  rawMetadata: RawDatasetMetadata | null;
  suppliedCleanRecords: CleanedNewsRecord[];
  qualityProfile: DataQualityProfile | null;
  cleanedRecords: CleanedNewsRecord[];
  cleaningLog: string[];
  comparisonRows: ComparisonIndicatorRow[];
  reproducibilityReport: ReproducibilityReport | null;
  duplicateResult: DuplicateDetectionResult | null;
  classifiedRecords: ClassifiedNewsRecord[];
  validatedRecords: ValidatedPrepRecord[];
  snapshots: AIReadySnapshot[];
  processingHistory: ProcessingLogEntry[];
  lastProcessedAt: string | null;
}

export function createInitialDataPrepState(): DataPrepWorkspaceState {
  return {
    activeStage: 'raw',
    stageStatuses: {
      raw: 'Pending',
      quality: 'Pending',
      cleaning: 'Pending',
      duplicates: 'Pending',
      shortlisting: 'Pending',
      validation: 'Pending',
      'ai-ready': 'Pending',
    },
    rawRecords: [],
    rawMetadata: null,
    suppliedCleanRecords: [],
    qualityProfile: null,
    cleanedRecords: [],
    cleaningLog: [],
    comparisonRows: [],
    reproducibilityReport: null,
    duplicateResult: null,
    classifiedRecords: [],
    validatedRecords: [],
    snapshots: [],
    processingHistory: [],
    lastProcessedAt: null,
  };
}

export function loadDataPrepState(): DataPrepWorkspaceState {
  if (typeof window === 'undefined') return createInitialDataPrepState();
  try {
    const raw = window.localStorage.getItem(DATA_PREP_STORAGE_KEY);
    if (!raw) return createInitialDataPrepState();
    const parsed = JSON.parse(raw) as Partial<DataPrepWorkspaceState>;
    const initial = createInitialDataPrepState();
    return {
      ...initial,
      ...parsed,
      stageStatuses: {
        ...initial.stageStatuses,
        ...(parsed.stageStatuses || {}),
      },
      rawRecords: Array.isArray(parsed.rawRecords) ? parsed.rawRecords : [],
      suppliedCleanRecords: Array.isArray(parsed.suppliedCleanRecords)
        ? parsed.suppliedCleanRecords
        : [],
      cleanedRecords: Array.isArray(parsed.cleanedRecords)
        ? parsed.cleanedRecords
        : [],
      cleaningLog: Array.isArray(parsed.cleaningLog) ? parsed.cleaningLog : [],
      comparisonRows: Array.isArray(parsed.comparisonRows)
        ? parsed.comparisonRows
        : [],
      classifiedRecords: Array.isArray(parsed.classifiedRecords)
        ? parsed.classifiedRecords
        : [],
      validatedRecords: Array.isArray(parsed.validatedRecords)
        ? parsed.validatedRecords
        : [],
      snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : [],
      processingHistory: Array.isArray(parsed.processingHistory)
        ? parsed.processingHistory
        : [],
    };
  } catch {
    return createInitialDataPrepState();
  }
}

export function saveDataPrepState(state: DataPrepWorkspaceState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DATA_PREP_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully handle quota limits
  }
}

export function resetDataPrepStorage(): DataPrepWorkspaceState {
  const fresh = createInitialDataPrepState();
  saveDataPrepState(fresh);
  return fresh;
}
