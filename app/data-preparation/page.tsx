'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  OverallWorkflowStatus,
  PrepStageId,
  ProcessingLogEntry,
  FloodClassificationLabel,
  AIReadySnapshot,
} from '@/types/data-prep';
import { PageHeader } from '@/components/shared/PageHeader';
import { useSimulation } from '@/components/shared/SimulationProvider';
import { PipelineStepper } from '@/components/data-prep/PipelineStepper';
import { Stage1RawData } from '@/components/data-prep/Stage1RawData';
import { Stage2DataQuality } from '@/components/data-prep/Stage2DataQuality';
import { Stage3DataCleaning } from '@/components/data-prep/Stage3DataCleaning';
import { Stage4DuplicateDetection } from '@/components/data-prep/Stage4DuplicateDetection';
import { Stage5FloodShortlisting } from '@/components/data-prep/Stage5FloodShortlisting';
import { Stage6Validation } from '@/components/data-prep/Stage6Validation';
import { Stage7AIReady } from '@/components/data-prep/Stage7AIReady';
import { ProcessingHistoryPanel } from '@/components/data-prep/ProcessingHistoryPanel';
import {
  parseRawNewsCSV,
  parseSuppliedCleanedCSV,
} from '@/lib/data-prep/raw-data-loader';
import { analyzeDataQuality } from '@/lib/data-prep/missing-value-analyzer';
import {
  buildBeforeAfterComparison,
  buildReproducibilityReport,
  runDataCleaningPipeline,
} from '@/lib/data-prep/data-cleaner';
import { detectDuplicates } from '@/lib/data-prep/duplicate-detector';
import { classifyDatasetForFloods } from '@/lib/data-prep/flood-classifier';
import { validateShortlistedRecords } from '@/lib/data-prep/validation-engine';
import { buildAIReadySnapshot } from '@/lib/data-prep/ai-dataset-builder';
import {
  createInitialDataPrepState,
  DataPrepWorkspaceState,
  loadDataPrepState,
  saveDataPrepState,
} from '@/lib/data-prep/prep-storage';

function workflowBadgeStyle(status: OverallWorkflowStatus): string {
  switch (status) {
    case 'Completed':
      return 'border-[#B6DDD6] bg-[#EAF3F1] text-[#0D7A6E]';
    case 'Processing':
      return 'border-[#B6D2EA] bg-[#EAF2F9] text-[#1D5A8A]';
    case 'Needs Review':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'Not Started':
    default:
      return 'border-[#DCE4EC] bg-[#F3F5F8] text-[#526174]';
  }
}

function makeLogEntry(
  partial: Omit<ProcessingLogEntry, 'id' | 'timestamp'>
): ProcessingLogEntry {
  return {
    id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...partial,
  };
}

export default function DataPreparationPage() {
  const {
    state: simState,
    integrationStatus,
    publishAiReadySnapshot,
    pushToast,
  } = useSimulation();

  const [workspace, setWorkspace] = useState<DataPrepWorkspaceState>(() =>
    createInitialDataPrepState()
  );
  const [hydrated, setHydrated] = useState(false);
  const [importingRaw, setImportingRaw] = useState(false);
  const [groqRunning, setGroqRunning] = useState(false);
  const [groqNotice, setGroqNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Hydrate persisted pipeline workspace asynchronously after mount
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const saved = loadDataPrepState();
      setWorkspace(saved);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist workspace updates after initial hydration
  useEffect(() => {
    if (!hydrated) return;
    saveDataPrepState(workspace);
  }, [workspace, hydrated]);

  const latestSnapshot =
    workspace.snapshots.length > 0 ? workspace.snapshots[0] : null;

  const overallStatus: OverallWorkflowStatus = useMemo(() => {
    if (importingRaw || groqRunning) return 'Processing';
    if (workspace.rawRecords.length === 0) return 'Not Started';

    const statuses = Object.values(workspace.stageStatuses);
    if (
      statuses.includes('Needs Review') ||
      (workspace.reproducibilityReport &&
        !workspace.reproducibilityReport.scriptMatchesSupplied)
    ) {
      if (workspace.stageStatuses['ai-ready'] === 'Completed') {
        return 'Completed';
      }
      return 'Needs Review';
    }
    if (workspace.stageStatuses['ai-ready'] === 'Completed') {
      return 'Completed';
    }
    return 'Processing';
  }, [workspace, importingRaw, groqRunning]);

  const stageCounts: Record<PrepStageId, number | null> = useMemo(() => {
    const floodCount = workspace.classifiedRecords.length
      ? workspace.classifiedRecords.filter(
          (c) => c.classification === 'Flood Related'
        ).length
      : null;

    return {
      raw: workspace.rawRecords.length > 0 ? workspace.rawRecords.length : null,
      quality: workspace.qualityProfile
        ? workspace.qualityProfile.totalDetectedIssues
        : null,
      cleaning:
        workspace.cleanedRecords.length > 0
          ? workspace.cleanedRecords.length
          : null,
      duplicates: workspace.duplicateResult
        ? workspace.duplicateResult.uniqueRetainedCount
        : null,
      shortlisting: floodCount,
      validation:
        workspace.stageStatuses.validation === 'Pending'
          ? null
          : workspace.validatedRecords.length,
      'ai-ready': latestSnapshot ? latestSnapshot.eligibleCount : null,
    };
  }, [workspace, latestSnapshot]);

  const acceptedRecordsCount = useMemo(() => {
    if (latestSnapshot) return latestSnapshot.eligibleCount;
    if (workspace.duplicateResult) {
      return workspace.duplicateResult.uniqueRetainedCount;
    }
    return workspace.cleanedRecords.length;
  }, [latestSnapshot, workspace.duplicateResult, workspace.cleanedRecords]);

  const reviewRecordsCount = useMemo(() => {
    if (latestSnapshot) return latestSnapshot.reviewQueueCount;
    if (workspace.validatedRecords.length > 0) {
      return workspace.validatedRecords.filter(
        (v) => v.validationStatus === 'Needs Review'
      ).length;
    }
    if (workspace.reproducibilityReport) {
      return workspace.reproducibilityReport.absentFromSuppliedCleanCount;
    }
    return 0;
  }, [
    latestSnapshot,
    workspace.validatedRecords,
    workspace.reproducibilityReport,
  ]);

  const deduplicatedSourceRecords = useMemo(() => {
    if (workspace.duplicateResult) {
      return workspace.duplicateResult.deduplicatedRecords;
    }
    return workspace.cleanedRecords;
  }, [workspace.duplicateResult, workspace.cleanedRecords]);

  // ── Stage 1 Handlers ────────────────────────────────────────────────────────
  const handleImportSuppliedDatasets = async () => {
    setImportingRaw(true);
    setLoadError(null);
    setGroqNotice(null);
    try {
      const [rawRes, cleanRes] = await Promise.all([
        fetch('/datasets/news.csv'),
        fetch('/datasets/clean_news.csv'),
      ]);

      if (!rawRes.ok) {
        throw new Error(`Failed to fetch /datasets/news.csv (${rawRes.status})`);
      }

      const rawText = await rawRes.text();
      const { records: rawRecords, metadata } = parseRawNewsCSV(
        rawText,
        'news.csv'
      );

      let suppliedCleanRecords = [] as ReturnType<typeof parseSuppliedCleanedCSV>;
      if (cleanRes.ok) {
        const cleanText = await cleanRes.text();
        suppliedCleanRecords = parseSuppliedCleanedCSV(cleanText);
      }

      const now = new Date().toISOString();
      const sourceSummary = metadata.sourceDistribution
        .map((s) => `${s.source}: ${s.count}`)
        .join(', ');

      setWorkspace((prev) => ({
        ...prev,
        activeStage: 'raw',
        rawRecords,
        rawMetadata: metadata,
        suppliedCleanRecords,
        qualityProfile: null,
        cleanedRecords: [],
        cleaningLog: [],
        comparisonRows: [],
        reproducibilityReport: null,
        duplicateResult: null,
        classifiedRecords: [],
        validatedRecords: [],
        snapshots: [],
        stageStatuses: {
          raw: 'Completed',
          quality: 'Pending',
          cleaning: 'Pending',
          duplicates: 'Pending',
          shortlisting: 'Pending',
          validation: 'Pending',
          'ai-ready': 'Pending',
        },
        lastProcessedAt: now,
        processingHistory: [
          makeLogEntry({
            operation: '01. Raw Data Ingestion',
            inputCount: rawRecords.length,
            outputCount: rawRecords.length,
            status: 'Completed',
            issuesFound: 0,
            details: `Imported ${rawRecords.length} raw records from news.csv (${sourceSummary}) and loaded ${suppliedCleanRecords.length} rows from clean_news.csv as reference.`,
            snapshotReport: {
              'Raw Rows (news.csv)': rawRecords.length,
              'Reference Clean Rows (clean_news.csv)': suppliedCleanRecords.length,
              Columns: metadata.columnCount,
            },
          }),
          ...prev.processingHistory,
        ],
      }));

      pushToast({
        type: 'success',
        title: 'Supplied datasets imported',
        description: `Loaded ${rawRecords.length} raw news records and ${suppliedCleanRecords.length} cleaned reference rows.`,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to import datasets.';
      setLoadError(msg);
      pushToast({ type: 'error', title: 'Dataset import failed', description: msg });
    } finally {
      setImportingRaw(false);
    }
  };

  const handleUploadCustomRawCSV = async (file: File) => {
    setImportingRaw(true);
    setLoadError(null);
    setGroqNotice(null);
    try {
      const text = await file.text();
      const { records: rawRecords, metadata } = parseRawNewsCSV(
        text,
        file.name
      );
      if (rawRecords.length === 0) {
        throw new Error('The uploaded CSV contains 0 parseable rows.');
      }

      const now = new Date().toISOString();
      setWorkspace((prev) => ({
        ...prev,
        activeStage: 'raw',
        rawRecords,
        rawMetadata: metadata,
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
        stageStatuses: {
          raw: 'Completed',
          quality: 'Pending',
          cleaning: 'Pending',
          duplicates: 'Pending',
          shortlisting: 'Pending',
          validation: 'Pending',
          'ai-ready': 'Pending',
        },
        lastProcessedAt: now,
        processingHistory: [
          makeLogEntry({
            operation: '01. Custom Raw CSV Upload',
            inputCount: rawRecords.length,
            outputCount: rawRecords.length,
            status: 'Completed',
            issuesFound: 0,
            details: `Imported custom raw CSV "${file.name}" (${rawRecords.length} records, ${metadata.columnCount} columns).`,
          }),
          ...prev.processingHistory,
        ],
      }));
      pushToast({
        type: 'success',
        title: 'Custom CSV imported',
        description: `Imported ${rawRecords.length} rows from ${file.name}.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'CSV import failed.';
      setLoadError(msg);
      pushToast({ type: 'error', title: 'CSV import failed', description: msg });
    } finally {
      setImportingRaw(false);
    }
  };

  // ── Stage 2 Handler ─────────────────────────────────────────────────────────
  const handleRunQualityAnalysis = () => {
    if (workspace.rawRecords.length === 0) return;
    const profile = analyzeDataQuality(workspace.rawRecords);
    const now = new Date().toISOString();

    setWorkspace((prev) => ({
      ...prev,
      qualityProfile: profile,
      lastProcessedAt: now,
      stageStatuses: {
        ...prev.stageStatuses,
        quality: profile.totalDetectedIssues > 0 ? 'Needs Review' : 'Completed',
      },
      processingHistory: [
        makeLogEntry({
          operation: '02. Data Quality Analysis',
          inputCount: profile.totalRecordsChecked,
          outputCount: profile.recordsWithoutIssues,
          status:
            profile.totalDetectedIssues > 0 ? 'Needs Review' : 'Completed',
          issuesFound: profile.totalDetectedIssues,
          details: `Detected ${profile.totalDetectedIssues} field issues across ${profile.recordsWithMissingFields} affected records (${profile.recordsWithoutIssues} records complete).`,
          snapshotReport: {
            'Records Checked': profile.totalRecordsChecked,
            'Affected Records': profile.recordsWithMissingFields,
            'Clean Records': profile.recordsWithoutIssues,
            'Total Field Issues': profile.totalDetectedIssues,
          },
        }),
        ...prev.processingHistory,
      ],
    }));
  };

  // ── Stage 3 Handler ─────────────────────────────────────────────────────────
  const handleRunCleaning = () => {
    if (workspace.rawRecords.length === 0) return;
    const result = runDataCleaningPipeline(workspace.rawRecords);
    const comparisonRows = buildBeforeAfterComparison(
      workspace.rawRecords,
      result.cleanedRecords,
      workspace.suppliedCleanRecords
    );
    const reproducibilityReport =
      workspace.suppliedCleanRecords.length > 0
        ? buildReproducibilityReport(
            workspace.rawRecords,
            result.cleanedRecords,
            workspace.suppliedCleanRecords
          )
        : null;

    const now = new Date().toISOString();
    const hasDiscrepancy = Boolean(
      reproducibilityReport && !reproducibilityReport.scriptMatchesSupplied
    );

    setWorkspace((prev) => ({
      ...prev,
      cleanedRecords: result.cleanedRecords,
      cleaningLog: result.operationLog,
      comparisonRows,
      reproducibilityReport,
      duplicateResult: null,
      classifiedRecords: [],
      validatedRecords: [],
      snapshots: [],
      lastProcessedAt: now,
      stageStatuses: {
        ...prev.stageStatuses,
        cleaning: hasDiscrepancy ? 'Needs Review' : 'Completed',
        duplicates: 'Pending',
        shortlisting: 'Pending',
        validation: 'Pending',
        'ai-ready': 'Pending',
      },
      processingHistory: [
        makeLogEntry({
          operation: '03. Data Cleaning & Standardization',
          inputCount: workspace.rawRecords.length,
          outputCount: result.cleanedRecords.length,
          status: hasDiscrepancy ? 'Needs Review' : 'Completed',
          issuesFound: reproducibilityReport
            ? reproducibilityReport.absentFromSuppliedCleanCount
            : 0,
          details: hasDiscrepancy && reproducibilityReport
            ? `Cleaning produced ${result.cleanedRecords.length} records. Reproducibility check flagged ${reproducibilityReport.absentFromSuppliedCleanCount} raw records absent from supplied clean_news.csv (${reproducibilityReport.suppliedCleanCount} rows).`
            : `Standardized ${result.cleanedRecords.length} records with MD5 IDs, normalized timestamps, and explicit missing placeholders.`,
          snapshotReport: {
            'Raw Input': workspace.rawRecords.length,
            'Script Output': result.cleanedRecords.length,
            'Supplied Clean': workspace.suppliedCleanRecords.length,
            Unreconciled: reproducibilityReport
              ? reproducibilityReport.absentFromSuppliedCleanCount
              : 0,
          },
        }),
        ...prev.processingHistory,
      ],
    }));
  };

  // ── Stage 4 Handlers ────────────────────────────────────────────────────────
  const handleRunDuplicateDetection = () => {
    if (workspace.cleanedRecords.length === 0) return;
    const dupResult = detectDuplicates(workspace.cleanedRecords);
    const now = new Date().toISOString();

    setWorkspace((prev) => ({
      ...prev,
      duplicateResult: dupResult,
      classifiedRecords: [],
      validatedRecords: [],
      snapshots: [],
      lastProcessedAt: now,
      stageStatuses: {
        ...prev.stageStatuses,
        duplicates: dupResult.pairs.length > 0 ? 'Needs Review' : 'Completed',
        shortlisting: 'Pending',
        validation: 'Pending',
        'ai-ready': 'Pending',
      },
      processingHistory: [
        makeLogEntry({
          operation: '04. Duplicate Detection',
          inputCount: dupResult.totalChecked,
          outputCount: dupResult.uniqueRetainedCount,
          status: dupResult.pairs.length > 0 ? 'Needs Review' : 'Completed',
          issuesFound: dupResult.pairs.length,
          details: `Checked ${dupResult.totalChecked} records across URLs, (source + headline), and article IDs. Found ${dupResult.pairs.length} duplicate pair(s); ${dupResult.uniqueRetainedCount} unique retained.`,
        }),
        ...prev.processingHistory,
      ],
    }));
  };

  const handleRemoveConfirmedDuplicates = () => {
    if (!workspace.duplicateResult) return;
    const now = new Date().toISOString();
    const updatedPairs = workspace.duplicateResult.pairs.map((p) => ({
      ...p,
      confirmedRemoved: true,
    }));
    const updatedResult = {
      ...workspace.duplicateResult,
      pairs: updatedPairs,
      manualReviewCount: 0,
    };

    setWorkspace((prev) => ({
      ...prev,
      duplicateResult: updatedResult,
      lastProcessedAt: now,
      stageStatuses: {
        ...prev.stageStatuses,
        duplicates: 'Completed',
      },
      processingHistory: [
        makeLogEntry({
          operation: '04. Confirmed Duplicates Removed',
          inputCount: updatedResult.totalChecked,
          outputCount: updatedResult.uniqueRetainedCount,
          status: 'Completed',
          issuesFound: 0,
          details: `Removed ${updatedPairs.length} confirmed duplicate pair(s) while preserving raw records in archive.`,
        }),
        ...prev.processingHistory,
      ],
    }));
    pushToast({
      type: 'success',
      title: 'Duplicates resolved',
      description: 'Confirmed duplicate records excluded cleanly.',
    });
  };

  // ── Stage 5 Handlers ────────────────────────────────────────────────────────
  const handleRunDeterministicScreening = () => {
    if (deduplicatedSourceRecords.length === 0) return;
    setGroqNotice(null);
    const classified = classifyDatasetForFloods(deduplicatedSourceRecords);
    const now = new Date().toISOString();
    const floodCount = classified.filter(
      (c) => c.classification === 'Flood Related'
    ).length;
    const reviewCount = classified.filter(
      (c) => c.classification === 'Needs Manual Review'
    ).length;

    setWorkspace((prev) => ({
      ...prev,
      classifiedRecords: classified,
      validatedRecords: [],
      snapshots: [],
      lastProcessedAt: now,
      stageStatuses: {
        ...prev.stageStatuses,
        shortlisting: reviewCount > 0 ? 'Needs Review' : 'Completed',
        validation: 'Pending',
        'ai-ready': 'Pending',
      },
      processingHistory: [
        makeLogEntry({
          operation: '05. Flood-Specific Shortlisting',
          inputCount: deduplicatedSourceRecords.length,
          outputCount: floodCount,
          status: reviewCount > 0 ? 'Needs Review' : 'Completed',
          issuesFound: reviewCount,
          details: `Screened ${deduplicatedSourceRecords.length} deduplicated articles: ${floodCount} Flood Related, ${reviewCount} Needs Manual Review.`,
          snapshotReport: {
            'Articles Screened': deduplicatedSourceRecords.length,
            'Flood Related': floodCount,
            'Needs Manual Review': reviewCount,
          },
        }),
        ...prev.processingHistory,
      ],
    }));
  };

  const handleRunGroqClassification = async () => {
    if (deduplicatedSourceRecords.length === 0) return;
    setGroqRunning(true);
    setGroqNotice(null);
    try {
      const res = await fetch('/api/data-prep/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: deduplicatedSourceRecords }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Classification request failed');
      }

      if (data.warning) {
        setGroqNotice(data.warning);
      }

      const classified = data.results as typeof workspace.classifiedRecords;
      const now = new Date().toISOString();
      const floodCount = classified.filter(
        (c) => c.classification === 'Flood Related'
      ).length;
      const reviewCount = classified.filter(
        (c) => c.classification === 'Needs Manual Review'
      ).length;

      setWorkspace((prev) => ({
        ...prev,
        classifiedRecords: classified,
        validatedRecords: [],
        snapshots: [],
        lastProcessedAt: now,
        stageStatuses: {
          ...prev.stageStatuses,
          shortlisting: reviewCount > 0 ? 'Needs Review' : 'Completed',
          validation: 'Pending',
          'ai-ready': 'Pending',
        },
        processingHistory: [
          makeLogEntry({
            operation:
              data.mode === 'groq'
                ? '05. Groq Flood Classification'
                : '05. Flood Screening (Rule Fallback)',
            inputCount: deduplicatedSourceRecords.length,
            outputCount: floodCount,
            status: reviewCount > 0 ? 'Needs Review' : 'Completed',
            issuesFound: reviewCount,
            details:
              data.warning ||
              `Completed classification (${data.mode}): ${floodCount} Flood Related, ${reviewCount} Needs Manual Review.`,
          }),
          ...prev.processingHistory,
        ],
      }));
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to classify articles.';
      setGroqNotice(msg);
      pushToast({ type: 'error', title: 'Classification error', description: msg });
    } finally {
      setGroqRunning(false);
    }
  };

  const handleManualClassificationChange = (
    id: string,
    classification: FloodClassificationLabel,
    reason: string
  ) => {
    const now = new Date().toISOString();
    setWorkspace((prev) => {
      const updated = prev.classifiedRecords.map((item) =>
        item.id === id
          ? {
              ...item,
              classification,
              reviewStatus: 'Manually Reviewed' as const,
              reviewerNote: reason,
              reason: `Manually reviewed (${classification}): ${reason}`,
            }
          : item
      );
      const target = prev.classifiedRecords.find((c) => c.id === id);
      const pendingReview = updated.filter(
        (c) => c.classification === 'Needs Manual Review'
      ).length;

      return {
        ...prev,
        classifiedRecords: updated,
        validatedRecords: [],
        snapshots: [],
        lastProcessedAt: now,
        stageStatuses: {
          ...prev.stageStatuses,
          shortlisting: pendingReview > 0 ? 'Needs Review' : 'Completed',
          validation: 'Pending',
          'ai-ready': 'Pending',
        },
        processingHistory: [
          makeLogEntry({
            operation: '05. Manual Classification Override',
            inputCount: 1,
            outputCount: classification === 'Flood Related' ? 1 : 0,
            status: 'Completed',
            issuesFound: 0,
            details: `Analyst reclassified "${target?.record.title || id}" to ${classification}. Reason: ${reason}`,
          }),
          ...prev.processingHistory,
        ],
      };
    });
    pushToast({
      type: 'info',
      title: 'Classification updated',
      description: `Analyst classification updated to ${classification}.`,
    });
  };

  // ── Stage 6 Handler ─────────────────────────────────────────────────────────
  const handleRunValidation = () => {
    if (workspace.classifiedRecords.length === 0) return;

    const unremovedDupIds = new Set(
      (workspace.duplicateResult?.pairs || [])
        .filter((p) => !p.confirmedRemoved)
        .map((p) => workspace.cleanedRecords.find((r) => r.rowIndex === p.duplicateRowIndex)?.id || '')
        .filter(Boolean)
    );

    const validated = validateShortlistedRecords(
      workspace.classifiedRecords,
      unremovedDupIds
    );
    const readyCount = validated.filter(
      (v) => v.validationStatus === 'Ready for AI'
    ).length;
    const reviewCount = validated.filter(
      (v) => v.validationStatus === 'Needs Review'
    ).length;
    const rejectedCount = validated.filter(
      (v) => v.validationStatus === 'Rejected'
    ).length;
    const now = new Date().toISOString();

    setWorkspace((prev) => ({
      ...prev,
      validatedRecords: validated,
      snapshots: [],
      lastProcessedAt: now,
      stageStatuses: {
        ...prev.stageStatuses,
        validation: reviewCount > 0 ? 'Needs Review' : 'Completed',
        'ai-ready': 'Pending',
      },
      processingHistory: [
        makeLogEntry({
          operation: '06. Validation & Gate Checks',
          inputCount: validated.length,
          outputCount: readyCount,
          status: reviewCount > 0 ? 'Needs Review' : 'Completed',
          issuesFound: reviewCount + rejectedCount,
          details: `Validated ${validated.length} flood-shortlist candidates: ${readyCount} Ready for AI, ${reviewCount} Needs Review, ${rejectedCount} Rejected.`,
          snapshotReport: {
            'Candidates Validated': validated.length,
            'Ready for AI': readyCount,
            'Needs Review': reviewCount,
            Rejected: rejectedCount,
          },
        }),
        ...prev.processingHistory,
      ],
    }));
  };

  // ── Stage 7 Handlers ────────────────────────────────────────────────────────
  const handleBuildSnapshot = (): AIReadySnapshot => {
    const snapshot = buildAIReadySnapshot({
      validatedRecords: workspace.validatedRecords,
      totalProcessed: workspace.rawRecords.length,
      datasetName: workspace.rawMetadata?.datasetName || 'news.csv',
      previousSnapshotsCount: workspace.snapshots.length,
    });

    const now = new Date().toISOString();
    setWorkspace((prev) => ({
      ...prev,
      snapshots: [snapshot, ...prev.snapshots],
      lastProcessedAt: now,
      stageStatuses: {
        ...prev.stageStatuses,
        'ai-ready': snapshot.eligibleCount > 0 ? 'Completed' : 'Needs Review',
      },
      processingHistory: [
        makeLogEntry({
          operation: '07. AI-Ready Snapshot Generated',
          inputCount: workspace.validatedRecords.length,
          outputCount: snapshot.eligibleCount,
          status: snapshot.eligibleCount > 0 ? 'Completed' : 'Needs Review',
          issuesFound: snapshot.reviewQueueCount,
          details:
            snapshot.eligibleCount > 0
              ? `Assembled ${snapshot.version} with ${snapshot.eligibleCount} eligible flood-specific records (${snapshot.reviewQueueCount} held in review queue).`
              : `Assembled ${snapshot.version} with 0 eligible flood-specific records (honest filtering preserved; no records invented).`,
          snapshotReport: {
            Version: snapshot.version,
            'Total Raw Processed': snapshot.totalProcessed,
            'Eligible AI Records': snapshot.eligibleCount,
            'Review Queue': snapshot.reviewQueueCount,
          },
        }),
        ...prev.processingHistory,
      ],
    }));

    return snapshot;
  };

  const handlePublishToAgent = (snapshot: AIReadySnapshot) => {
    publishAiReadySnapshot(snapshot);
    setWorkspace((prev) => ({
      ...prev,
      processingHistory: [
        makeLogEntry({
          operation: '07. Published Snapshot to AI Agent Workspace',
          inputCount: snapshot.eligibleCount,
          outputCount: snapshot.eligibleCount,
          status: 'Completed',
          issuesFound: 0,
          details: `Published ${snapshot.version} (${snapshot.eligibleCount} validated flood records) to AI Agent Workspace.`,
        }),
        ...prev.processingHistory,
      ],
    }));
  };

  // ── Restart Pipeline (Idempotent, no duplicates) ────────────────────────────
  const handleRestartPipeline = () => {
    const now = new Date().toISOString();
    setGroqNotice(null);
    setWorkspace((prev) => ({
      ...prev,
      activeStage: 'raw',
      qualityProfile: null,
      cleanedRecords: [],
      cleaningLog: [],
      comparisonRows: [],
      reproducibilityReport: null,
      duplicateResult: null,
      classifiedRecords: [],
      validatedRecords: [],
      snapshots: [],
      lastProcessedAt: now,
      stageStatuses: {
        raw: prev.rawRecords.length > 0 ? 'Completed' : 'Pending',
        quality: 'Pending',
        cleaning: 'Pending',
        duplicates: 'Pending',
        shortlisting: 'Pending',
        validation: 'Pending',
        'ai-ready': 'Pending',
      },
      processingHistory: [
        makeLogEntry({
          operation: 'Pipeline Restarted (Idempotent)',
          inputCount: prev.rawRecords.length,
          outputCount: 0,
          status: 'Completed',
          issuesFound: 0,
          details: `Cleared derived processing outputs while retaining ${prev.rawRecords.length} original raw records without duplication.`,
        }),
        ...prev.processingHistory,
      ],
    }));
    pushToast({
      type: 'info',
      title: 'Pipeline reset',
      description: 'Pipeline stages reset cleanly with zero duplicate records created.',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Preparation & Processing"
        description="Transform raw news information into structured, validated and flood-specific data ready for AI analysis."
        breadcrumb="Data Preparation"
        badge={
          <span
            className={`inline-flex items-center rounded border px-2.5 py-0.5 text-[11px] font-medium ${workflowBadgeStyle(
              overallStatus
            )}`}
          >
            Workflow Status: {overallStatus}
          </span>
        }
      />

      {loadError && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {loadError}
        </div>
      )}

      <PipelineStepper
        activeStage={workspace.activeStage}
        stageStatuses={workspace.stageStatuses}
        stageCounts={stageCounts}
        onSelectStage={(stage) =>
          setWorkspace((prev) => ({ ...prev, activeStage: stage }))
        }
        datasetName={workspace.rawMetadata?.datasetName || 'No dataset loaded'}
        lastProcessedAt={workspace.lastProcessedAt}
        totalRecords={workspace.rawRecords.length}
        acceptedRecords={acceptedRecordsCount}
        reviewRecords={reviewRecordsCount}
        onRestartPipeline={handleRestartPipeline}
      />

      {workspace.activeStage === 'raw' && (
        <Stage1RawData
          records={workspace.rawRecords}
          metadata={workspace.rawMetadata}
          loading={importingRaw}
          onImportSuppliedDatasets={handleImportSuppliedDatasets}
          onUploadCustomRawCSV={handleUploadCustomRawCSV}
          onProceedToQuality={() => {
            if (!workspace.qualityProfile && workspace.rawRecords.length > 0) {
              handleRunQualityAnalysis();
            }
            setWorkspace((prev) => ({ ...prev, activeStage: 'quality' }));
          }}
        />
      )}

      {workspace.activeStage === 'quality' && (
        <Stage2DataQuality
          rawRecords={workspace.rawRecords}
          profile={workspace.qualityProfile}
          onRunQualityAnalysis={handleRunQualityAnalysis}
          onProceedToCleaning={() => {
            if (
              workspace.cleanedRecords.length === 0 &&
              workspace.rawRecords.length > 0
            ) {
              handleRunCleaning();
            }
            setWorkspace((prev) => ({ ...prev, activeStage: 'cleaning' }));
          }}
        />
      )}

      {workspace.activeStage === 'cleaning' && (
        <Stage3DataCleaning
          rawRecords={workspace.rawRecords}
          cleanedRecords={workspace.cleanedRecords}
          cleaningLog={workspace.cleaningLog}
          comparisonRows={workspace.comparisonRows}
          reproducibilityReport={workspace.reproducibilityReport}
          onRunCleaning={handleRunCleaning}
          onProceedToDuplicates={() => {
            if (
              !workspace.duplicateResult &&
              workspace.cleanedRecords.length > 0
            ) {
              handleRunDuplicateDetection();
            }
            setWorkspace((prev) => ({ ...prev, activeStage: 'duplicates' }));
          }}
        />
      )}

      {workspace.activeStage === 'duplicates' && (
        <Stage4DuplicateDetection
          cleanedRecords={workspace.cleanedRecords}
          duplicateResult={workspace.duplicateResult}
          onRunDuplicateDetection={handleRunDuplicateDetection}
          onRemoveConfirmedDuplicates={handleRemoveConfirmedDuplicates}
          onProceedToShortlisting={() => {
            if (
              workspace.classifiedRecords.length === 0 &&
              deduplicatedSourceRecords.length > 0
            ) {
              handleRunDeterministicScreening();
            }
            setWorkspace((prev) => ({ ...prev, activeStage: 'shortlisting' }));
          }}
        />
      )}

      {workspace.activeStage === 'shortlisting' && (
        <Stage5FloodShortlisting
          sourceRecords={deduplicatedSourceRecords}
          classifiedRecords={workspace.classifiedRecords}
          groqConfigured={Boolean(integrationStatus?.groq.configured)}
          groqRunning={groqRunning}
          groqNotice={groqNotice}
          onRunDeterministicScreening={handleRunDeterministicScreening}
          onRunGroqClassification={handleRunGroqClassification}
          onManualClassificationChange={handleManualClassificationChange}
          onProceedToValidation={() => {
            if (
              workspace.stageStatuses.validation === 'Pending' &&
              workspace.classifiedRecords.length > 0
            ) {
              handleRunValidation();
            }
            setWorkspace((prev) => ({ ...prev, activeStage: 'validation' }));
          }}
        />
      )}

      {workspace.activeStage === 'validation' && (
        <Stage6Validation
          classifiedRecords={workspace.classifiedRecords}
          validatedRecords={workspace.validatedRecords}
          validationCompleted={workspace.stageStatuses.validation !== 'Pending'}
          onRunValidation={handleRunValidation}
          onProceedToAIReady={() => {
            if (workspace.snapshots.length === 0) {
              handleBuildSnapshot();
            }
            setWorkspace((prev) => ({ ...prev, activeStage: 'ai-ready' }));
          }}
        />
      )}

      {workspace.activeStage === 'ai-ready' && (
        <Stage7AIReady
          validationCompleted={workspace.stageStatuses.validation !== 'Pending'}
          validatedRecords={workspace.validatedRecords}
          latestSnapshot={latestSnapshot}
          publishedSnapshot={simState.activeAiReadySnapshot}
          onBuildSnapshot={handleBuildSnapshot}
          onPublishToAgent={handlePublishToAgent}
          onJumpToShortlisting={() =>
            setWorkspace((prev) => ({ ...prev, activeStage: 'shortlisting' }))
          }
        />
      )}

      <ProcessingHistoryPanel entries={workspace.processingHistory} />
    </div>
  );
}
