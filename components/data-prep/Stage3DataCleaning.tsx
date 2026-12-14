'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Download,
  Eye,
  FileText,
  Play,
  RefreshCw,
} from 'lucide-react';
import {
  CleanedNewsRecord,
  ComparisonIndicatorRow,
  RawNewsRecord,
  ReproducibilityReport,
} from '@/types/data-prep';
import { cleanedRecordsToCSV } from '@/lib/data-prep/cleaned-csv-export';

interface Stage3DataCleaningProps {
  rawRecords: RawNewsRecord[];
  cleanedRecords: CleanedNewsRecord[];
  cleaningLog: string[];
  comparisonRows: ComparisonIndicatorRow[];
  reproducibilityReport: ReproducibilityReport | null;
  onRunCleaning: () => void;
  onProceedToDuplicates: () => void;
}

export function Stage3DataCleaning({
  rawRecords,
  cleanedRecords,
  cleaningLog,
  comparisonRows,
  reproducibilityReport,
  onRunCleaning,
  onProceedToDuplicates,
}: Stage3DataCleaningProps) {
  const [viewMode, setViewMode] = useState<'comparison' | 'preview' | 'log'>(
    'comparison'
  );
  const [showUnreconciled, setShowUnreconciled] = useState(false);

  if (rawRecords.length === 0) {
    return (
      <div className="rounded-md border border-[#DCE4EC] bg-white p-6 text-xs text-[#526174]">
        Import the raw dataset in <strong>01. Raw Data Ingestion</strong> before running data cleaning.
      </div>
    );
  }

  const handleDownloadCleanedCSV = () => {
    if (cleanedRecords.length === 0) return;
    const csv = cleanedRecordsToCSV(cleanedRecords);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'floodshield_cleaned_news.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header & Interactive Controls */}
      <div className="rounded-md border border-[#DCE4EC] bg-white p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-[17px] font-semibold text-[#182536]">
              03. Data Cleaning &amp; Standardization
            </h2>
            <p className="text-[13px] text-[#526174] mt-0.5">
              Clean and normalize the collected news records to improve consistency and prepare them for classification.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRunCleaning}
              className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1F649B]"
            >
              <Play className="h-3.5 w-3.5" />
              Run Data Cleaning
            </button>

            <button
              type="button"
              disabled={cleanedRecords.length === 0}
              onClick={() => setViewMode('preview')}
              className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8] disabled:opacity-45"
            >
              <Eye className="h-3.5 w-3.5 text-[#526174]" />
              Preview Cleaned Dataset
            </button>

            <button
              type="button"
              disabled={cleanedRecords.length === 0}
              onClick={() => setViewMode('comparison')}
              className="rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8] disabled:opacity-45"
            >
              Compare Before &amp; After
            </button>

            <button
              type="button"
              disabled={cleanedRecords.length === 0}
              onClick={handleDownloadCleanedCSV}
              className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8] disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5 text-[#526174]" />
              Download Cleaned CSV
            </button>

            <button
              type="button"
              disabled={cleaningLog.length === 0}
              onClick={() => setViewMode('log')}
              className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8] disabled:opacity-45"
            >
              <FileText className="h-3.5 w-3.5 text-[#526174]" />
              View Processing Log
            </button>
          </div>
        </div>

        {/* Missing-value Policy Reference */}
        <div className="rounded border border-[#DCE4EC] bg-[#F3F5F8] px-3.5 py-2.5 text-xs text-[#526174] flex flex-wrap items-center justify-between gap-2">
          <span>
            Policies applied (matching <code>cleaning.py</code>): whitespace normalized · missing{' '}
            <code>location → &quot;Unknown&quot;</code> · missing{' '}
            <code>disaster_type → &quot;N/A&quot;</code> · missing{' '}
            <code>summary</code> retained &amp; flagged · derived MD5{' '}
            <code>id</code>, <code>date</code>, <code>hour</code>. Placeholder labels are never treated as recovered measurements.
          </span>
          {cleanedRecords.length > 0 && (
            <button
              type="button"
              onClick={onProceedToDuplicates}
              className="font-medium text-[#2878B9] hover:underline shrink-0"
            >
              Proceed to 04. Deduplication →
            </button>
          )}
        </div>
      </div>

      {cleanedRecords.length > 0 && (
        <>
          {/* Before-and-After Comparison / Cleaned Preview / Processing Log */}
          {viewMode === 'comparison' && (
            <section className="rounded-md border border-[#DCE4EC] bg-white overflow-hidden">
              <div className="px-4 py-3 border-b border-[#DCE4EC]">
                <h3 className="text-[14px] font-semibold text-[#182536]">
                  Before-and-after quality comparison
                </h3>
                <p className="text-xs text-[#526174]">
                  Calculated dynamically from raw records, re-run cleaning logic, and supplied <code>clean_news.csv</code>.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#DCE4EC] bg-[#F3F5F8] text-[#526174]">
                      <th className="py-2.5 px-4 font-medium">
                        Quality Indicator
                      </th>
                      <th className="py-2.5 px-4 font-medium text-right">
                        Raw Data (news.csv)
                      </th>
                      <th className="py-2.5 px-4 font-medium text-right">
                        Re-run Cleaning Output
                      </th>
                      <th className="py-2.5 px-4 font-medium text-right">
                        Supplied Cleaned Data (clean_news.csv)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE4EC] tabular-nums">
                    {comparisonRows.map((row) => (
                      <tr key={row.indicator} className="hover:bg-[#F3F5F8]/60">
                        <td className="py-2.5 px-4 font-medium text-[#182536]">
                          {row.indicator}
                        </td>
                        <td className="py-2.5 px-4 text-right text-[#526174]">
                          {row.rawValue}
                        </td>
                        <td className="py-2.5 px-4 text-right font-semibold text-[#2878B9]">
                          {row.scriptCleanedValue}
                        </td>
                        <td className="py-2.5 px-4 text-right font-semibold text-[#182536]">
                          {row.suppliedCleanedValue}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {viewMode === 'preview' && (
            <section className="rounded-md border border-[#DCE4EC] bg-white overflow-hidden">
              <div className="px-4 py-3 border-b border-[#DCE4EC] flex items-center justify-between">
                <h3 className="text-[14px] font-semibold text-[#182536]">
                  Cleaned dataset preview ({cleanedRecords.length} records)
                </h3>
                <span className="text-xs text-[#526174]">
                  Showing first 30 rows
                </span>
              </div>
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-[#F3F5F8]">
                    <tr className="border-b border-[#DCE4EC] text-[#526174]">
                      <th className="py-2 px-3 font-medium">id</th>
                      <th className="py-2 px-3 font-medium">source</th>
                      <th className="py-2 px-3 font-medium">date / hour</th>
                      <th className="py-2 px-3 font-medium">category</th>
                      <th className="py-2 px-3 font-medium">disaster_type</th>
                      <th className="py-2 px-3 font-medium">location</th>
                      <th className="py-2 px-3 font-medium">title</th>
                      <th className="py-2 px-3 font-medium">summary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE4EC]">
                    {cleanedRecords.slice(0, 30).map((r) => (
                      <tr key={r.id} className="hover:bg-[#F3F5F8]/60">
                        <td className="py-2 px-3 font-mono text-[#2878B9]">
                          {r.id}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap text-[#182536]">
                          {r.source}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap tabular-nums text-[#526174]">
                          {r.date} ({r.hour}h)
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap text-[#182536]">
                          {r.category}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          {r.disaster_type === 'N/A' ? (
                            <span className="text-[#526174] italic">N/A</span>
                          ) : (
                            r.disaster_type
                          )}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          {r.location === 'Unknown' ? (
                            <span className="text-amber-700 italic">Unknown</span>
                          ) : (
                            r.location
                          )}
                        </td>
                        <td className="py-2 px-3 max-w-[220px] truncate text-[#182536]">
                          {r.title}
                        </td>
                        <td className="py-2 px-3 max-w-[180px] truncate text-[#526174]">
                          {r.summary || (
                            <span className="text-amber-700 italic">
                              (flagged missing)
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {viewMode === 'log' && (
            <section className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-2">
              <h3 className="text-[14px] font-semibold text-[#182536]">
                Cleaning execution log
              </h3>
              <div className="rounded border border-[#DCE4EC] bg-[#F3F5F8] p-3 space-y-1.5 text-xs font-mono text-[#182536]">
                {cleaningLog.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            </section>
          )}

          {/* Cleaning Reproducibility Report */}
          {reproducibilityReport && (
            <section className="rounded-md border border-[#DCE4EC] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DCE4EC] pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-700" />
                    <h3 className="text-[15px] font-semibold text-[#182536]">
                      Cleaning Reproducibility Report
                    </h3>
                  </div>
                  <p className="text-xs text-[#526174] mt-0.5">
                    Transparent provenance check comparing the raw dataset, the implemented cleaning script, and the supplied cleaned CSV snapshot.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onRunCleaning}
                  className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-1.5 text-xs font-medium text-[#2878B9] hover:bg-[#EAF2F9]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Re-run Cleaning Script Logic
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 border border-[#DCE4EC] rounded divide-y sm:divide-y-0 sm:divide-x divide-[#DCE4EC] text-xs tabular-nums">
                <div className="p-3">
                  <div className="text-[#526174]">Original raw records</div>
                  <div className="text-lg font-semibold text-[#182536] mt-0.5">
                    {reproducibilityReport.rawCount}
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-[#526174]">Supplied cleaned</div>
                  <div className="text-lg font-semibold text-[#182536] mt-0.5">
                    {reproducibilityReport.suppliedCleanCount}
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-[#526174]">Matching URLs</div>
                  <div className="text-lg font-semibold text-emerald-700 mt-0.5">
                    {reproducibilityReport.matchingUrls}
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-[#526174]">Absent from cleaned</div>
                  <div className="text-lg font-semibold text-amber-700 mt-0.5">
                    {reproducibilityReport.absentFromSuppliedCleanCount}
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-[#526174]">Re-run script output</div>
                  <div className="text-lg font-semibold text-[#2878B9] mt-0.5">
                    {reproducibilityReport.reRunScriptCount}
                  </div>
                </div>
              </div>

              <div className="rounded border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
                {reproducibilityReport.explanation} (Cleaned-only URLs:{' '}
                {reproducibilityReport.cleanedOnlyUrls})
              </div>

              {/* Unreconciled Records Section */}
              {reproducibilityReport.unreconciledRecords.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-[#182536]">
                      Unreconciled Records (
                      {reproducibilityReport.unreconciledRecords.length} raw rows
                      absent from supplied clean_news.csv)
                    </h4>
                    <button
                      type="button"
                      onClick={() => setShowUnreconciled((v) => !v)}
                      className="text-xs font-medium text-[#2878B9] hover:underline"
                    >
                      {showUnreconciled
                        ? 'Hide unreconciled records'
                        : 'Inspect 28 unreconciled records'}
                    </button>
                  </div>

                  {showUnreconciled && (
                    <div className="overflow-x-auto max-h-72 border border-[#DCE4EC] rounded">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="sticky top-0 bg-[#F3F5F8]">
                          <tr className="border-b border-[#DCE4EC] text-[#526174]">
                            <th className="py-2 px-3 font-medium">Raw Row</th>
                            <th className="py-2 px-3 font-medium">Source</th>
                            <th className="py-2 px-3 font-medium">Category</th>
                            <th className="py-2 px-3 font-medium">Title</th>
                            <th className="py-2 px-3 font-medium">Published</th>
                            <th className="py-2 px-3 font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DCE4EC]">
                          {reproducibilityReport.unreconciledRecords.map((u) => (
                            <tr key={u.rowIndex} className="hover:bg-[#F3F5F8]/60">
                              <td className="py-2 px-3 tabular-nums text-[#526174]">
                                {u.rowIndex}
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap text-[#182536]">
                                {u.source}
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap text-[#526174]">
                                {u.category}
                              </td>
                              <td className="py-2 px-3 max-w-xs truncate text-[#182536]">
                                {u.title}
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap tabular-nums text-[#526174]">
                                {u.published_time}
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap">
                                <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                                  {u.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
