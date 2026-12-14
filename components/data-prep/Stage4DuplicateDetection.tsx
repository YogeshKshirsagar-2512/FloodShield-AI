'use client';

import React, { useState } from 'react';
import { Play, Trash2, X } from 'lucide-react';
import {
  CleanedNewsRecord,
  DuplicateDetectionResult,
  DuplicatePair,
} from '@/types/data-prep';

interface Stage4DuplicateDetectionProps {
  cleanedRecords: CleanedNewsRecord[];
  duplicateResult: DuplicateDetectionResult | null;
  onRunDuplicateDetection: () => void;
  onRemoveConfirmedDuplicates: () => void;
  onProceedToShortlisting: () => void;
}

export function Stage4DuplicateDetection({
  cleanedRecords,
  duplicateResult,
  onRunDuplicateDetection,
  onRemoveConfirmedDuplicates,
  onProceedToShortlisting,
}: Stage4DuplicateDetectionProps) {
  const [inspectPair, setInspectPair] = useState<DuplicatePair | null>(null);

  if (cleanedRecords.length === 0) {
    return (
      <div className="rounded-md border border-[#DCE4EC] bg-white p-6 text-xs text-[#526174]">
        Run <strong>03. Data Cleaning &amp; Standardization</strong> before executing duplicate detection.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-md border border-[#DCE4EC] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-[17px] font-semibold text-[#182536]">
            04. Duplicate Detection &amp; Removal
          </h2>
          <p className="text-[13px] text-[#526174] mt-0.5">
            Identify repeated news articles and maintain a unique, traceable news dataset.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRunDuplicateDetection}
            className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1F649B]"
          >
            <Play className="h-3.5 w-3.5" />
            Run Duplicate Detection
          </button>

          {duplicateResult && duplicateResult.pairs.length > 0 && (
            <button
              type="button"
              onClick={onRemoveConfirmedDuplicates}
              className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Confirmed Duplicates
            </button>
          )}

          {duplicateResult && (
            <button
              type="button"
              onClick={onProceedToShortlisting}
              className="rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs font-medium text-[#2878B9] hover:bg-[#EAF2F9]"
            >
              Proceed to Shortlisting →
            </button>
          )}
        </div>
      </div>

      {duplicateResult && (
        <>
          {/* Summary Strip */}
          <div className="rounded-md border border-[#DCE4EC] bg-white grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE4EC] tabular-nums">
            <div className="p-4">
              <div className="text-[12px] text-[#526174]">
                Total records checked
              </div>
              <div className="text-xl font-semibold text-[#182536] mt-0.5">
                {duplicateResult.totalChecked}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[12px] text-[#526174]">
                Duplicate URL records
              </div>
              <div className="text-xl font-semibold text-[#182536] mt-0.5">
                {duplicateResult.duplicateUrlCount}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[12px] text-[#526174]">
                Duplicate headline records
              </div>
              <div className="text-xl font-semibold text-[#182536] mt-0.5">
                {duplicateResult.duplicateHeadlineCount}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[12px] text-[#526174]">
                Unique records retained
              </div>
              <div className="text-xl font-semibold text-emerald-700 mt-0.5">
                {duplicateResult.uniqueRetainedCount}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[12px] text-[#526174]">
                Requiring manual review
              </div>
              <div className="text-xl font-semibold text-amber-700 mt-0.5">
                {duplicateResult.manualReviewCount}
              </div>
            </div>
          </div>

          {/* Detected Duplicate Pairs Table */}
          <section className="rounded-md border border-[#DCE4EC] bg-white overflow-hidden">
            <div className="px-4 py-3 border-b border-[#DCE4EC]">
              <h3 className="text-[14px] font-semibold text-[#182536]">
                Detected duplicate pairs ({duplicateResult.pairs.length})
              </h3>
              <p className="text-xs text-[#526174]">
                Checks exact URL matches, source + normalized headline combinations, and MD5 article IDs. Original raw records remain preserved.
              </p>
            </div>

            {duplicateResult.pairs.length === 0 ? (
              <div className="p-6 text-xs text-[#526174]">
                No duplicate URLs, article IDs, or source + normalized headline pairs found across {duplicateResult.totalChecked} checked records. All {duplicateResult.uniqueRetainedCount} records are unique and retained.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#DCE4EC] bg-[#F3F5F8] text-[#526174]">
                      <th className="py-2 px-4 font-medium">Article title</th>
                      <th className="py-2 px-3 font-medium">Source</th>
                      <th className="py-2 px-3 font-medium">Original URL</th>
                      <th className="py-2 px-3 font-medium">
                        Duplicate URL / Match
                      </th>
                      <th className="py-2 px-3 font-medium">Duplicate reason</th>
                      <th className="py-2 px-4 font-medium text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE4EC]">
                    {duplicateResult.pairs.map((pair) => (
                      <tr key={pair.id} className="hover:bg-[#F3F5F8]/60">
                        <td className="py-2.5 px-4 max-w-xs truncate font-medium text-[#182536]">
                          {pair.articleTitle}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-[#526174]">
                          {pair.source}
                        </td>
                        <td className="py-2.5 px-3 max-w-[180px] truncate font-mono text-[11px] text-[#2878B9]">
                          {pair.originalUrl}
                        </td>
                        <td className="py-2.5 px-3 max-w-[180px] truncate font-mono text-[11px] text-[#526174]">
                          {pair.duplicateUrlOrMatch}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-amber-800">
                          {pair.reason}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setInspectPair(pair)}
                            className="text-xs font-medium text-[#2878B9] hover:underline"
                          >
                            Inspect pair
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {inspectPair && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14243A]/60 p-4"
          onClick={() => setInspectPair(null)}
        >
          <div
            className="w-full max-w-lg rounded-md border border-[#DCE4EC] bg-white p-5 space-y-3 shadow-lg text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-[#DCE4EC] pb-2">
              <h3 className="text-sm font-semibold text-[#182536]">
                Duplicate Pair Inspection
              </h3>
              <button
                type="button"
                onClick={() => setInspectPair(null)}
                className="p-1 text-[#526174]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <strong>Reason:</strong> {inspectPair.reason}
            </div>
            <div>
              <strong>Primary Row #{inspectPair.primaryRowIndex}:</strong>{' '}
              <span className="font-mono break-all">
                {inspectPair.originalUrl}
              </span>
            </div>
            <div>
              <strong>Duplicate Row #{inspectPair.duplicateRowIndex}:</strong>{' '}
              <span className="font-mono break-all">
                {inspectPair.duplicateUrlOrMatch}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
