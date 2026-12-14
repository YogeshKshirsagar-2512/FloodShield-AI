'use client';

import React, { useMemo, useState } from 'react';
import {
  Play,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronRight,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  ClassifiedNewsRecord,
  ValidatedPrepRecord,
  ValidationStatus,
} from '@/types/data-prep';

interface Stage6ValidationProps {
  classifiedRecords: ClassifiedNewsRecord[];
  validatedRecords: ValidatedPrepRecord[];
  validationCompleted: boolean;
  onRunValidation: () => void;
  onProceedToAIReady: () => void;
}

function statusBadgeClass(status: ValidationStatus): string {
  switch (status) {
    case 'Ready for AI':
      return 'bg-[#EAF3F1] text-[#0D7A6E] border-[#B6DDD6]';
    case 'Valid':
      return 'bg-[#EAF2F9] text-[#1D5A8A] border-[#B6D2EA]';
    case 'Needs Review':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Rejected':
    default:
      return 'bg-rose-50 text-rose-800 border-rose-200';
  }
}

export function Stage6Validation({
  classifiedRecords,
  validatedRecords,
  validationCompleted,
  onRunValidation,
  onProceedToAIReady,
}: Stage6ValidationProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | ValidationStatus>(
    'ALL'
  );
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map: Record<ValidationStatus, number> = {
      'Ready for AI': 0,
      Valid: 0,
      'Needs Review': 0,
      Rejected: 0,
    };
    for (const v of validatedRecords) {
      map[v.validationStatus]++;
    }
    return map;
  }, [validatedRecords]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return validatedRecords.filter((v) => {
      if (statusFilter !== 'ALL' && v.validationStatus !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = [
          v.classified.record.title,
          v.classified.record.source,
          v.classified.record.location,
          v.classified.classification,
          ...v.missingEssentialFields,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [validatedRecords, statusFilter, search]);

  if (classifiedRecords.length === 0) {
    return (
      <div className="rounded-md border border-[#DCE4EC] bg-white p-6 text-xs text-[#526174]">
        Complete <strong>05. Flood-Specific Data Shortlisting</strong> before
        validating records for the AI pipeline.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-md border border-[#DCE4EC] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-[17px] font-semibold text-[#182536]">
            06. Validation &amp; Processing
          </h2>
          <p className="text-[13px] text-[#526174] mt-0.5">
            Validate shortlisted flood-related records and prepare structured
            information for the AI pipeline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRunValidation}
            className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1F649B]"
          >
            <Play className="h-3.5 w-3.5" />
            Run Validation Checks
          </button>

          {(validationCompleted || validatedRecords.length > 0) && (
            <button
              type="button"
              onClick={onProceedToAIReady}
              className="inline-flex items-center gap-1.5 rounded bg-[#0D7A6E] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#09645A]"
            >
              Build AI-Ready Dataset
            </button>
          )}
        </div>
      </div>

      {/* Policy */}
      <div className="rounded-md border border-[#DCE4EC] bg-[#EAF2F9]/55 px-4 py-3 text-xs text-[#182536] flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 text-[#2878B9] shrink-0 mt-0.5" />
        <p>
          <strong>Strict AI Ingestion Gate:</strong> Each record is checked for
          title, source, valid HTTP(S) URL, parseable publication time,
          non-placeholder location (not &ldquo;Unknown&rdquo;), Flood Related
          classification, supporting textual evidence, and duplicate uniqueness.
          Incomplete records are never auto-approved, and missing hydrological
          data (rainfall, river levels, coordinates) is never fabricated.
        </p>
      </div>

      {!validationCompleted && validatedRecords.length === 0 ? (
        <div className="rounded-md border border-[#DCE4EC] bg-white p-8 text-center">
          <p className="text-sm font-medium text-[#182536]">
            {classifiedRecords.length} classified records ready for validation
          </p>
          <p className="text-xs text-[#526174] mt-1">
            Click <strong>Run Validation Checks</strong> to inspect pass/fail
            results across all eight validation rules for flood candidates.
          </p>
        </div>
      ) : validationCompleted && validatedRecords.length === 0 ? (
        <div className="rounded-md border border-[#DCE4EC] bg-white p-8 text-center space-y-2">
          <p className="text-sm font-medium text-[#182536]">
            Validation completed — 0 flood candidates present in shortlist
          </p>
          <p className="text-xs text-[#526174] max-w-xl mx-auto">
            None of the {classifiedRecords.length} classified articles were
            marked as Flood Related, Potentially Flood Related, or Needs Manual
            Review, so 0 records entered the validation queue. Continue to{' '}
            <strong>07. AI-Ready Dataset</strong> or review articles in Stage 05.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-md border border-[#DCE4EC] bg-white p-3.5">
              <div className="text-[11px] font-medium text-[#526174] uppercase tracking-wide">
                Ready for AI
              </div>
              <div className="mt-1 text-xl font-semibold text-[#0D7A6E] tabular-nums">
                {counts['Ready for AI']}
              </div>
              <div className="text-[11px] text-[#526174]">
                Passed all 8 flood &amp; quality checks
              </div>
            </div>

            <div className="rounded-md border border-[#DCE4EC] bg-white p-3.5">
              <div className="text-[11px] font-medium text-[#526174] uppercase tracking-wide">
                Valid (Non-Flood)
              </div>
              <div className="mt-1 text-xl font-semibold text-[#1D5A8A] tabular-nums">
                {counts.Valid}
              </div>
              <div className="text-[11px] text-[#526174]">
                Well-formed non-flood articles
              </div>
            </div>

            <div className="rounded-md border border-[#DCE4EC] bg-white p-3.5">
              <div className="text-[11px] font-medium text-[#526174] uppercase tracking-wide">
                Needs Review
              </div>
              <div className="mt-1 text-xl font-semibold text-amber-800 tabular-nums">
                {counts['Needs Review']}
              </div>
              <div className="text-[11px] text-[#526174]">
                Missing fields or uncertain classification
              </div>
            </div>

            <div className="rounded-md border border-[#DCE4EC] bg-white p-3.5">
              <div className="text-[11px] font-medium text-[#526174] uppercase tracking-wide">
                Rejected
              </div>
              <div className="mt-1 text-xl font-semibold text-rose-700 tabular-nums">
                {counts.Rejected}
              </div>
              <div className="text-[11px] text-[#526174]">
                Excluded disasters, duplicates, or invalid core fields
              </div>
            </div>
          </div>

          <div className="rounded-md border border-[#DCE4EC] bg-white overflow-hidden">
            <div className="p-3.5 border-b border-[#DCE4EC] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="h-3.5 w-3.5 text-[#526174] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search validation records or missing fields..."
                  aria-label="Search validation records"
                  className="w-full rounded border border-[#DCE4EC] bg-white pl-8 pr-3 py-1.5 text-xs text-[#182536] focus:border-[#2878B9] focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'ALL' | ValidationStatus)
                }
                aria-label="Filter by validation status"
                className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-xs text-[#182536] focus:border-[#2878B9] focus:outline-none"
              >
                <option value="ALL">
                  All Statuses ({validatedRecords.length})
                </option>
                <option value="Ready for AI">
                  Ready for AI ({counts['Ready for AI']})
                </option>
                <option value="Needs Review">
                  Needs Review ({counts['Needs Review']})
                </option>
                <option value="Valid">Valid ({counts.Valid})</option>
                <option value="Rejected">Rejected ({counts.Rejected})</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE4EC] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-[#526174]">
                    <th className="py-2.5 px-3 w-8"></th>
                    <th className="py-2.5 px-3">Article</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">
                      Classification
                    </th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Location</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">
                      Validation Checks
                    </th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4EC] text-xs">
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-[#526174]"
                      >
                        No records match the current validation filter.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => {
                      const isOpen = expandedId === item.id;
                      const passedCount = item.checks.filter(
                        (c) => c.passed
                      ).length;
                      return (
                        <React.Fragment key={item.id}>
                          <tr
                            onClick={() =>
                              setExpandedId(isOpen ? null : item.id)
                            }
                            className="hover:bg-[#F8FAFC] cursor-pointer"
                          >
                            <td className="py-2.5 px-3 text-[#526174]">
                              {isOpen ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                              )}
                            </td>
                            <td className="py-2.5 px-3 max-w-[340px]">
                              <div className="font-medium text-[#182536]">
                                {item.classified.record.title}
                              </div>
                              <div className="text-[11px] text-[#526174]">
                                {item.classified.record.source} · ID{' '}
                                <span className="font-mono">
                                  {item.classified.record.id}
                                </span>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap text-[#182536]">
                              {item.classified.classification}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap text-[#526174]">
                              {item.classified.record.location}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span className="font-mono text-[#182536] tabular-nums">
                                {passedCount}/{item.checks.length}
                              </span>{' '}
                              <span className="text-[11px] text-[#526174]">
                                passed
                              </span>
                              {item.missingEssentialFields.length > 0 && (
                                <div className="text-[10px] text-amber-800 mt-0.5">
                                  Missing:{' '}
                                  {item.missingEssentialFields.join(', ')}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span
                                className={`inline-block rounded border px-2 py-0.5 text-[11px] font-medium ${statusBadgeClass(
                                  item.validationStatus
                                )}`}
                              >
                                {item.validationStatus}
                              </span>
                            </td>
                          </tr>

                          {isOpen && (
                            <tr className="bg-[#F8FAFC]">
                              <td colSpan={6} className="p-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                  {item.checks.map((chk) => (
                                    <div
                                      key={`${item.id}-${chk.check}`}
                                      className="rounded border border-[#DCE4EC] bg-white p-2.5 flex items-start gap-2"
                                    >
                                      {chk.passed ? (
                                        <CheckCircle2 className="h-3.5 w-3.5 text-[#0D7A6E] shrink-0 mt-0.5" />
                                      ) : (
                                        <XCircle className="h-3.5 w-3.5 text-rose-600 shrink-0 mt-0.5" />
                                      )}
                                      <div>
                                        <div className="text-[11px] font-semibold text-[#182536]">
                                          {chk.check}
                                        </div>
                                        <div className="text-[11px] text-[#526174]">
                                          {chk.detail}
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
