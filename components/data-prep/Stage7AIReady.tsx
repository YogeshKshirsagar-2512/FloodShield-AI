'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Download,
  Send,
  Table2,
  Braces,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import {
  AIReadySnapshot,
  ValidatedPrepRecord,
} from '@/types/data-prep';
import { aiReadySnapshotToCSV } from '@/lib/data-prep/ai-dataset-builder';
import { formatDateTime } from '@/lib/utils/date';

interface Stage7AIReadyProps {
  validationCompleted: boolean;
  validatedRecords: ValidatedPrepRecord[];
  latestSnapshot: AIReadySnapshot | null;
  publishedSnapshot: AIReadySnapshot | null;
  onBuildSnapshot: () => AIReadySnapshot;
  onPublishToAgent: (snapshot: AIReadySnapshot) => void;
  onJumpToShortlisting: () => void;
}

type PreviewMode = 'table' | 'json' | 'review_queue';

export function Stage7AIReady({
  validationCompleted,
  validatedRecords,
  latestSnapshot,
  publishedSnapshot,
  onBuildSnapshot,
  onPublishToAgent,
  onJumpToShortlisting,
}: Stage7AIReadyProps) {
  const [viewMode, setViewMode] = useState<PreviewMode>('table');
  const [publishWarning, setPublishWarning] = useState<string | null>(null);
  const [publishSuccess, setPublishSuccess] = useState<string | null>(null);

  const reviewQueue = useMemo(
    () =>
      validatedRecords.filter((v) => v.validationStatus === 'Needs Review'),
    [validatedRecords]
  );

  const handleDownloadCSV = () => {
    if (!latestSnapshot) return;
    const csv = aiReadySnapshotToCSV(latestSnapshot.records);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai_ready_flood_dataset_${latestSnapshot.version}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePublishClick = () => {
    setPublishWarning(null);
    setPublishSuccess(null);

    const snapshot = latestSnapshot ?? onBuildSnapshot();
    if (snapshot.eligibleCount === 0) {
      setPublishWarning(
        'No eligible flood-specific records available for AI ingestion.'
      );
      return;
    }

    onPublishToAgent(snapshot);
    setPublishSuccess(
      `Published ${snapshot.version} (${snapshot.eligibleCount} eligible flood record${snapshot.eligibleCount === 1 ? '' : 's'}) to the AI Agent Workspace.`
    );
  };

  if (!validationCompleted && validatedRecords.length === 0) {
    return (
      <div className="rounded-md border border-[#DCE4EC] bg-white p-6 text-xs text-[#526174]">
        Complete <strong>06. Validation &amp; Processing</strong> to assemble
        the final AI-ready flood dataset.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-md border border-[#DCE4EC] bg-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-[17px] font-semibold text-[#182536]">
            07. AI-Ready Dataset
          </h2>
          <p className="text-[13px] text-[#526174] mt-0.5">
            Review the final structured flood-related information available for
            the AI Agent Workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setPublishWarning(null);
              setPublishSuccess(null);
              onBuildSnapshot();
            }}
            className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Rebuild Snapshot
          </button>

          <button
            type="button"
            onClick={handleDownloadCSV}
            disabled={!latestSnapshot}
            className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download CSV
          </button>

          <button
            type="button"
            onClick={handlePublishClick}
            className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1F649B]"
          >
            <Send className="h-3.5 w-3.5" />
            Publish Dataset to AI Agent Workspace
          </button>
        </div>
      </div>

      {/* Readiness Summary */}
      {latestSnapshot && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-md border border-[#DCE4EC] bg-white p-3.5">
            <div className="text-[11px] font-medium text-[#526174] uppercase tracking-wide">
              Snapshot Version
            </div>
            <div className="mt-1 text-lg font-semibold font-mono text-[#182536]">
              {latestSnapshot.version}
            </div>
            <div className="text-[11px] text-[#526174]">
              {formatDateTime(latestSnapshot.createdAt)}
            </div>
          </div>

          <div className="rounded-md border border-[#DCE4EC] bg-white p-3.5">
            <div className="text-[11px] font-medium text-[#526174] uppercase tracking-wide">
              Eligible AI Records
            </div>
            <div className="mt-1 text-xl font-semibold text-[#0D7A6E] tabular-nums">
              {latestSnapshot.eligibleCount}
            </div>
            <div className="text-[11px] text-[#526174]">
              Validated Flood Related only
            </div>
          </div>

          <div className="rounded-md border border-[#DCE4EC] bg-white p-3.5">
            <div className="text-[11px] font-medium text-[#526174] uppercase tracking-wide">
              Review Queue
            </div>
            <div className="mt-1 text-xl font-semibold text-amber-800 tabular-nums">
              {latestSnapshot.reviewQueueCount}
            </div>
            <div className="text-[11px] text-[#526174]">
              Held back for manual inspection
            </div>
          </div>

          <div className="rounded-md border border-[#DCE4EC] bg-white p-3.5">
            <div className="text-[11px] font-medium text-[#526174] uppercase tracking-wide">
              Agent Feed Status
            </div>
            <div className="mt-1 text-sm font-semibold text-[#182536]">
              {publishedSnapshot
                ? `Active (${publishedSnapshot.version})`
                : 'Not Published'}
            </div>
            <div className="text-[11px] text-[#526174]">
              {publishedSnapshot
                ? `${publishedSnapshot.eligibleCount} record(s) in AI feed`
                : 'Click Publish when records qualify'}
            </div>
          </div>
        </div>
      )}

      {publishWarning && (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">{publishWarning}</div>
              <p className="mt-0.5 text-amber-800">
                Only validated <strong>Flood Related</strong> news articles can
                enter the AI-ready feed. Synthetic demo scenarios remain strictly
                isolated in the AI Agent Workspace.
              </p>
            </div>
          </div>
          <Link
            href="/agent"
            className="inline-flex items-center gap-1.5 rounded border border-amber-300 bg-white px-3 py-1.5 font-medium text-[#182536] hover:bg-amber-100/50 shrink-0"
          >
            Open Synthetic Demo Scenarios
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {publishSuccess && (
        <div className="rounded-md border border-[#B6DDD6] bg-[#EAF3F1] p-4 text-xs text-[#182536] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#0D7A6E] shrink-0" />
            <span className="font-medium">{publishSuccess}</span>
          </div>
          <Link
            href="/agent"
            className="inline-flex items-center gap-1.5 rounded bg-[#0D7A6E] px-3 py-1.5 font-medium text-white hover:bg-[#09645A] shrink-0"
          >
            Inspect in AI Agent Workspace
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Preview Panel */}
      <div className="rounded-md border border-[#DCE4EC] bg-white overflow-hidden">
        <div className="border-b border-[#DCE4EC] px-4 py-2.5 bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium ${
                viewMode === 'table'
                  ? 'bg-[#2878B9] text-white'
                  : 'text-[#526174] hover:text-[#182536] hover:bg-white'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Table View ({latestSnapshot?.records.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('json')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium ${
                viewMode === 'json'
                  ? 'bg-[#2878B9] text-white'
                  : 'text-[#526174] hover:text-[#182536] hover:bg-white'
              }`}
            >
              <Braces className="h-3.5 w-3.5" />
              JSON Preview
            </button>
            <button
              type="button"
              onClick={() => setViewMode('review_queue')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium ${
                viewMode === 'review_queue'
                  ? 'bg-[#2878B9] text-white'
                  : 'text-[#526174] hover:text-[#182536] hover:bg-white'
              }`}
            >
              Review Queue ({reviewQueue.length})
            </button>
          </div>

          <span className="text-[11px] text-[#526174]">
            16-field standardized AI ingestion schema
          </span>
        </div>

        {viewMode === 'table' && (
          <>
            {!latestSnapshot || latestSnapshot.records.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm font-medium text-[#182536]">
                  No eligible flood-specific records available for AI ingestion.
                </p>
                <p className="text-xs text-[#526174] max-w-xl mx-auto">
                  All records in the current pipeline run were classified as
                  non-flood news, other disasters, or require manual review
                  before entering the flood-specific AI context feed. Synthetic
                  demonstration scenarios are kept strictly separate.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onJumpToShortlisting}
                    className="rounded border border-[#DCE4EC] bg-white px-3 py-1.5 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8]"
                  >
                    Review Classification in Stage 05
                  </button>
                  <Link
                    href="/agent"
                    className="inline-flex items-center gap-1 rounded bg-[#2878B9] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1F649B]"
                  >
                    Use Synthetic Demo Scenarios in Agent Workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE4EC] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-[#526174]">
                      <th className="py-2.5 px-3 whitespace-nowrap">
                        event_id
                      </th>
                      <th className="py-2.5 px-3 whitespace-nowrap">
                        article_id
                      </th>
                      <th className="py-2.5 px-3">title</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">source</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">
                        normalized_location
                      </th>
                      <th className="py-2.5 px-3 whitespace-nowrap">
                        published_time
                      </th>
                      <th className="py-2.5 px-3 whitespace-nowrap">
                        flood_classification
                      </th>
                      <th className="py-2.5 px-3 whitespace-nowrap text-right">
                        confidence
                      </th>
                      <th className="py-2.5 px-3 whitespace-nowrap">
                        validation_status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE4EC] text-xs">
                    {latestSnapshot.records.map((rec) => (
                      <tr key={rec.article_id} className="hover:bg-[#F8FAFC]">
                        <td className="py-2.5 px-3 font-mono text-[11px] text-[#182536] whitespace-nowrap">
                          {rec.event_id}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-[#526174] whitespace-nowrap">
                          {rec.article_id}
                        </td>
                        <td className="py-2.5 px-3 max-w-[300px]">
                          <div className="font-medium text-[#182536]">
                            {rec.title}
                          </div>
                          {rec.summary && (
                            <div className="text-[11px] text-[#526174] line-clamp-1">
                              {rec.summary}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-[#182536]">
                          {rec.source}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-[#182536]">
                          {rec.normalized_location}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-[#526174]">
                          {rec.published_time
                            ? formatDateTime(rec.published_time)
                            : 'N/A'}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="rounded border border-[#B6D2EA] bg-[#EAF2F9] px-2 py-0.5 text-[11px] font-medium text-[#1D5A8A]">
                            {rec.flood_classification}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-right font-mono tabular-nums">
                          {rec.classification_confidence}%
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="rounded border border-[#B6DDD6] bg-[#EAF3F1] px-2 py-0.5 text-[11px] font-medium text-[#0D7A6E]">
                            {rec.validation_status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {viewMode === 'json' && (
          <div className="p-4">
            <pre className="max-h-[420px] overflow-auto rounded border border-[#DCE4EC] bg-[#111D30] p-4 text-[11px] leading-relaxed text-slate-100 font-mono">
              {JSON.stringify(latestSnapshot, null, 2)}
            </pre>
          </div>
        )}

        {viewMode === 'review_queue' && (
          <div className="overflow-x-auto">
            {reviewQueue.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#526174]">
                No items are currently in the validation review queue.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE4EC] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-[#526174]">
                    <th className="py-2.5 px-3">Title</th>
                    <th className="py-2.5 px-3">Source</th>
                    <th className="py-2.5 px-3">Classification</th>
                    <th className="py-2.5 px-3">Missing Essential Fields</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4EC] text-xs">
                  {reviewQueue.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-3 max-w-[320px] font-medium text-[#182536]">
                        {item.classified.record.title}
                      </td>
                      <td className="py-2.5 px-3 text-[#526174]">
                        {item.classified.record.source}
                      </td>
                      <td className="py-2.5 px-3 text-[#182536]">
                        {item.classified.classification}
                      </td>
                      <td className="py-2.5 px-3 text-amber-800">
                        {item.missingEssentialFields.length > 0
                          ? item.missingEssentialFields.join(', ')
                          : 'Needs analyst classification confirmation'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={onJumpToShortlisting}
                          className="text-xs font-medium text-[#2878B9] hover:underline"
                        >
                          Inspect in Stage 05
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
