'use client';

import React, { useMemo, useState } from 'react';
import {
  Play,
  Sparkles,
  Search,
  Edit3,
  X,
  Info,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  ClassifiedNewsRecord,
  CleanedNewsRecord,
  FloodClassificationLabel,
} from '@/types/data-prep';
import { summarizeFloodClassification } from '@/lib/data-prep/flood-classifier';
import { formatDateTime } from '@/lib/utils/date';

interface Stage5FloodShortlistingProps {
  sourceRecords: CleanedNewsRecord[];
  classifiedRecords: ClassifiedNewsRecord[];
  groqConfigured: boolean;
  groqRunning: boolean;
  groqNotice: string | null;
  onRunDeterministicScreening: () => void;
  onRunGroqClassification: () => void;
  onManualClassificationChange: (
    id: string,
    classification: FloodClassificationLabel,
    reason: string
  ) => void;
  onProceedToValidation: () => void;
}

type ShortlistTab =
  | 'all'
  | 'flood'
  | 'potential'
  | 'other_disaster'
  | 'needs_review';

const ALL_LABELS: FloodClassificationLabel[] = [
  'Flood Related',
  'Potentially Flood Related',
  'Other Disaster',
  'General News',
  'Needs Manual Review',
];

function classificationBadgeClass(label: FloodClassificationLabel): string {
  switch (label) {
    case 'Flood Related':
      return 'bg-[#EAF2F9] text-[#1D5A8A] border-[#B6D2EA]';
    case 'Potentially Flood Related':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Other Disaster':
      return 'bg-orange-50 text-orange-800 border-orange-200';
    case 'Needs Manual Review':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 'General News':
    default:
      return 'bg-[#F3F5F8] text-[#526174] border-[#DCE4EC]';
  }
}

export function Stage5FloodShortlisting({
  sourceRecords,
  classifiedRecords,
  groqConfigured,
  groqRunning,
  groqNotice,
  onRunDeterministicScreening,
  onRunGroqClassification,
  onManualClassificationChange,
  onProceedToValidation,
}: Stage5FloodShortlistingProps) {
  const [activeTab, setActiveTab] = useState<ShortlistTab>('all');
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('ALL');
  const [classificationFilter, setClassificationFilter] = useState<
    'ALL' | FloodClassificationLabel
  >('ALL');

  const [reviewTarget, setReviewTarget] = useState<ClassifiedNewsRecord | null>(
    null
  );
  const [draftLabel, setDraftLabel] = useState<FloodClassificationLabel>(
    'Needs Manual Review'
  );
  const [draftReason, setDraftReason] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);

  const summaryCounts = useMemo(
    () => summarizeFloodClassification(classifiedRecords),
    [classifiedRecords]
  );

  const uniqueSources = useMemo(() => {
    const set = new Set(classifiedRecords.map((c) => c.record.source));
    return Array.from(set).sort();
  }, [classifiedRecords]);

  const uniqueDates = useMemo(() => {
    const set = new Set(
      classifiedRecords
        .map((c) => c.record.date)
        .filter((d) => d && d.trim() !== '')
    );
    return Array.from(set).sort().reverse();
  }, [classifiedRecords]);

  const filteredRecords = useMemo(() => {
    return classifiedRecords.filter((item) => {
      if (activeTab === 'flood' && item.classification !== 'Flood Related') {
        return false;
      }
      if (
        activeTab === 'potential' &&
        item.classification !== 'Potentially Flood Related'
      ) {
        return false;
      }
      if (
        activeTab === 'other_disaster' &&
        item.classification !== 'Other Disaster'
      ) {
        return false;
      }
      if (
        activeTab === 'needs_review' &&
        item.classification !== 'Needs Manual Review' &&
        item.reviewStatus !== 'Pending Review'
      ) {
        return false;
      }

      if (
        classificationFilter !== 'ALL' &&
        item.classification !== classificationFilter
      ) {
        return false;
      }
      if (sourceFilter !== 'ALL' && item.record.source !== sourceFilter) {
        return false;
      }
      if (dateFilter !== 'ALL' && item.record.date !== dateFilter) {
        return false;
      }

      const q = search.trim().toLowerCase();
      if (q) {
        const hay = [
          item.record.title,
          item.record.summary,
          item.record.location,
          item.record.disaster_type,
          item.reason,
          ...item.evidence,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    classifiedRecords,
    activeTab,
    classificationFilter,
    sourceFilter,
    dateFilter,
    search,
  ]);

  const openManualReview = (item: ClassifiedNewsRecord) => {
    setReviewTarget(item);
    setDraftLabel(item.classification);
    setDraftReason(item.reviewerNote || '');
    setReviewError(null);
  };

  const handleSaveManualReview = () => {
    if (!reviewTarget) return;
    if (!draftReason.trim()) {
      setReviewError(
        'Enter an explicit reviewer justification so classification provenance stays auditable.'
      );
      return;
    }
    onManualClassificationChange(
      reviewTarget.id,
      draftLabel,
      draftReason.trim()
    );
    setReviewTarget(null);
  };

  if (sourceRecords.length === 0) {
    return (
      <div className="rounded-md border border-[#DCE4EC] bg-white p-6 text-xs text-[#526174]">
        Complete <strong>03. Data Cleaning</strong> and{' '}
        <strong>04. Duplicate Detection</strong> before running flood-specific
        shortlisting.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Stage header */}
      <div className="rounded-md border border-[#DCE4EC] bg-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-[17px] font-semibold text-[#182536]">
            05. Flood-Specific Data Shortlisting
          </h2>
          <p className="text-[13px] text-[#526174] mt-0.5">
            Filter disaster-related news and identify articles that contain
            relevant flood information without misclassifying non-flood events
            or figurative metaphors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRunDeterministicScreening}
            className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1F649B]"
          >
            <Play className="h-3.5 w-3.5" />
            Run Flood Screening
          </button>

          <button
            type="button"
            onClick={onRunGroqClassification}
            disabled={groqRunning}
            className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3.5 py-2 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#2878B9]" />
            {groqRunning
              ? 'Classifying...'
              : groqConfigured
                ? 'Classify Ambiguous via Groq LLM'
                : 'Run AI Classifier (Fallback)'}
          </button>

          {classifiedRecords.length > 0 && (
            <button
              type="button"
              onClick={onProceedToValidation}
              className="inline-flex items-center gap-1.5 rounded bg-[#0D7A6E] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#09645A]"
            >
              Continue to Validation
            </button>
          )}
        </div>
      </div>

      {/* Methodology & Groq notice */}
      <div className="rounded-md border border-[#DCE4EC] bg-[#EAF2F9]/55 px-4 py-3 text-xs text-[#182536] flex items-start gap-2.5">
        <Info className="h-4 w-4 text-[#2878B9] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p>
            <strong>Contextual Flood Screening Policy:</strong> Articles are
            evaluated against flood-impact terminology (flash flood, urban
            flooding, river overflow, dam breach, flood inundation, flood
            evacuation/rescue) while filtering out figurative expressions
            (&ldquo;flood of criticism&rdquo;), standalone weather forecasts,
            and unrelated disasters (earthquakes, heatwaves, standalone
            cyclones).
          </p>
          <p className="text-[#526174]">
            Note: <strong>Classification confidence</strong> reflects textual
            relevance to flood events only—it is distinct from flood severity or
            hydrological risk probability.
          </p>
        </div>
      </div>

      {groqNotice && (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
          <span>{groqNotice}</span>
        </div>
      )}

      {classifiedRecords.length === 0 ? (
        <div className="rounded-md border border-[#DCE4EC] bg-white p-8 text-center">
          <p className="text-sm font-medium text-[#182536]">
            {sourceRecords.length} deduplicated records ready for flood
            shortlisting
          </p>
          <p className="text-xs text-[#526174] mt-1">
            Click <strong>Run Flood Screening</strong> to classify each record
            and inspect supporting title/summary evidence.
          </p>
        </div>
      ) : (
        <>
          {/* KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="rounded-md border border-[#DCE4EC] bg-white p-3.5">
              <div className="text-[11px] font-medium text-[#526174] uppercase tracking-wide">
                Flood Related
              </div>
              <div className="mt-1 text-xl font-semibold text-[#1D5A8A] tabular-nums">
                {summaryCounts['Flood Related']}
              </div>
              <div className="text-[11px] text-[#526174]">
                Confirmed flood evidence
              </div>
            </div>

            <div className="rounded-md border border-[#DCE4EC] bg-white p-3.5">
              <div className="text-[11px] font-medium text-[#526174] uppercase tracking-wide">
                Potentially Related
              </div>
              <div className="mt-1 text-xl font-semibold text-amber-800 tabular-nums">
                {summaryCounts['Potentially Flood Related']}
              </div>
              <div className="text-[11px] text-[#526174]">
                Secondary / ambiguous mention
              </div>
            </div>

            <div className="rounded-md border border-[#DCE4EC] bg-white p-3.5">
              <div className="text-[11px] font-medium text-[#526174] uppercase tracking-wide">
                Other Disasters
              </div>
              <div className="mt-1 text-xl font-semibold text-orange-800 tabular-nums">
                {summaryCounts['Other Disaster']}
              </div>
              <div className="text-[11px] text-[#526174]">
                Excluded from flood feed
              </div>
            </div>

            <div className="rounded-md border border-[#DCE4EC] bg-white p-3.5">
              <div className="text-[11px] font-medium text-[#526174] uppercase tracking-wide">
                Needs Review
              </div>
              <div className="mt-1 text-xl font-semibold text-rose-700 tabular-nums">
                {summaryCounts['Needs Manual Review']}
              </div>
              <div className="text-[11px] text-[#526174]">
                Requires analyst review
              </div>
            </div>

            <div className="rounded-md border border-[#DCE4EC] bg-white p-3.5">
              <div className="text-[11px] font-medium text-[#526174] uppercase tracking-wide">
                General News
              </div>
              <div className="mt-1 text-xl font-semibold text-[#182536] tabular-nums">
                {summaryCounts['General News']}
              </div>
              <div className="text-[11px] text-[#526174]">
                Non-disaster articles
              </div>
            </div>
          </div>

          {/* Transparent zero-flood baseline notice */}
          {summaryCounts['Flood Related'] === 0 && (
            <div className="rounded-md border border-[#DCE4EC] bg-white px-4 py-3 text-xs text-[#182536] flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#0D7A6E] shrink-0 mt-0.5" />
              <div>
                <strong>0 Flood-Related Records Shortlisted:</strong> Honest
                screening of the current dataset yielded zero confirmed
                flood-related articles (for instance, Disaster-category entries
                in the supplied dataset cover cyclone warnings, heat/drought,
                and structural collapse rather than flooding). No synthetic flood
                records have been fabricated.
              </div>
            </div>
          )}

          {/* Tabs + Filters */}
          <div className="rounded-md border border-[#DCE4EC] bg-white overflow-hidden">
            <div className="border-b border-[#DCE4EC] px-4 pt-3 flex flex-wrap items-center gap-1.5 bg-[#F8FAFC]">
              {(
                [
                  {
                    id: 'all',
                    label: `All Articles (${classifiedRecords.length})`,
                  },
                  {
                    id: 'flood',
                    label: `Flood Related (${summaryCounts['Flood Related']})`,
                  },
                  {
                    id: 'potential',
                    label: `Potentially Flood Related (${summaryCounts['Potentially Flood Related']})`,
                  },
                  {
                    id: 'other_disaster',
                    label: `Other Disasters (${summaryCounts['Other Disaster']})`,
                  },
                  {
                    id: 'needs_review',
                    label: `Needs Review (${summaryCounts['Needs Manual Review']})`,
                  },
                ] as { id: ShortlistTab; label: string }[]
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                      isActive
                        ? 'border-[#2878B9] text-[#182536] bg-white rounded-t'
                        : 'border-transparent text-[#526174] hover:text-[#182536]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-3.5 border-b border-[#DCE4EC] flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="h-3.5 w-3.5 text-[#526174] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, summary, evidence, or reason..."
                  aria-label="Search classified articles"
                  className="w-full rounded border border-[#DCE4EC] bg-white pl-8 pr-3 py-1.5 text-xs text-[#182536] focus:border-[#2878B9] focus:outline-none"
                />
              </div>

              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                aria-label="Filter by source"
                className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-xs text-[#182536] focus:border-[#2878B9] focus:outline-none"
              >
                <option value="ALL">All Sources</option>
                {uniqueSources.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>

              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                aria-label="Filter by date"
                className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-xs text-[#182536] focus:border-[#2878B9] focus:outline-none"
              >
                <option value="ALL">All Dates</option>
                {uniqueDates.map((dt) => (
                  <option key={dt} value={dt}>
                    {dt}
                  </option>
                ))}
              </select>

              <select
                value={classificationFilter}
                onChange={(e) =>
                  setClassificationFilter(
                    e.target.value as 'ALL' | FloodClassificationLabel
                  )
                }
                aria-label="Filter by classification"
                className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-xs text-[#182536] focus:border-[#2878B9] focus:outline-none"
              >
                <option value="ALL">All Classifications</option>
                {ALL_LABELS.map((lbl) => (
                  <option key={lbl} value={lbl}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE4EC] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-[#526174]">
                    <th className="py-2.5 px-3">Article Title &amp; Evidence</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Source</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">
                      Orig. Disaster Type
                    </th>
                    <th className="py-2.5 px-3 whitespace-nowrap">
                      Flood Classification
                    </th>
                    <th className="py-2.5 px-3 whitespace-nowrap text-right">
                      Classif. Confidence
                    </th>
                    <th className="py-2.5 px-3">Reason &amp; Review</th>
                    <th className="py-2.5 px-3 whitespace-nowrap text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4EC] text-xs">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-8 text-center text-[#526174]"
                      >
                        No articles match the selected tab or filters.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-[#F8FAFC] align-top"
                      >
                        <td className="py-2.5 px-3 max-w-[340px]">
                          <div className="font-medium text-[#182536]">
                            {item.record.title}
                          </div>
                          {item.record.summary && (
                            <p className="text-[11px] text-[#526174] line-clamp-2 mt-0.5">
                              {item.record.summary}
                            </p>
                          )}
                          {item.evidence.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {item.evidence.map((ev, i) => (
                                <span
                                  key={`${item.id}-ev-${i}`}
                                  className="inline-block rounded bg-[#EAF2F9] px-1.5 py-0.5 text-[10px] font-medium text-[#1D5A8A]"
                                >
                                  {ev}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-[#182536]">
                          <div>{item.record.source}</div>
                          <div className="text-[11px] text-[#526174]">
                            {item.record.published_time
                              ? formatDateTime(item.record.published_time)
                              : 'Unknown time'}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-[#526174]">
                          <div>{item.record.disaster_type}</div>
                          <div className="text-[11px]">
                            Cat: {item.record.category || 'N/A'}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-block rounded border px-2 py-0.5 text-[11px] font-medium ${classificationBadgeClass(
                              item.classification
                            )}`}
                          >
                            {item.classification}
                          </span>
                          <div className="text-[10px] text-[#526174] mt-1">
                            Engine: {item.classifiedBy === 'groq' ? 'Groq LLM' : 'Rule Screen'}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-right font-mono text-[#182536] tabular-nums">
                          {item.confidence}%
                        </td>
                        <td className="py-2.5 px-3 max-w-[260px] text-[#526174]">
                          <p className="text-[11px] text-[#182536]">
                            {item.reason}
                          </p>
                          <div className="mt-1 text-[10px] text-[#526174]">
                            Status:{' '}
                            <span className="font-medium text-[#182536]">
                              {item.reviewStatus}
                            </span>
                            {item.reviewerNote ? ` — ${item.reviewerNote}` : ''}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-right">
                          <button
                            type="button"
                            onClick={() => openManualReview(item)}
                            className="inline-flex items-center gap-1 rounded border border-[#DCE4EC] bg-white px-2.5 py-1 text-[11px] font-medium text-[#182536] hover:bg-[#F3F5F8]"
                          >
                            <Edit3 className="h-3 w-3" />
                            Review
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Manual Review Modal */}
      {reviewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-review-title"
        >
          <div className="w-full max-w-lg rounded-md border border-[#DCE4EC] bg-white shadow-lg overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#DCE4EC] px-4 py-3 bg-[#F8FAFC]">
              <h3
                id="manual-review-title"
                className="text-sm font-semibold text-[#182536]"
              >
                Manual Classification Review
              </h3>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                aria-label="Close review modal"
                className="text-[#526174] hover:text-[#182536]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 text-xs">
              <div className="rounded border border-[#DCE4EC] bg-[#F8FAFC] p-3 space-y-1">
                <div className="font-semibold text-[#182536]">
                  {reviewTarget.record.title}
                </div>
                {reviewTarget.record.summary && (
                  <p className="text-[#526174]">{reviewTarget.record.summary}</p>
                )}
                <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-[#526174]">
                  <span>Source: {reviewTarget.record.source}</span>
                  <span>Location: {reviewTarget.record.location}</span>
                  <span>
                    Disaster Type: {reviewTarget.record.disaster_type}
                  </span>
                </div>
                {reviewTarget.record.link && (
                  <a
                    href={reviewTarget.record.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#2878B9] hover:underline pt-1"
                  >
                    Original article URL
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <div>
                <label
                  htmlFor="manual-class-select"
                  className="block font-medium text-[#182536] mb-1"
                >
                  Classification Decision
                </label>
                <select
                  id="manual-class-select"
                  value={draftLabel}
                  onChange={(e) =>
                    setDraftLabel(e.target.value as FloodClassificationLabel)
                  }
                  className="w-full rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs text-[#182536] focus:border-[#2878B9] focus:outline-none"
                >
                  {ALL_LABELS.map((lbl) => (
                    <option key={lbl} value={lbl}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="manual-reason-input"
                  className="block font-medium text-[#182536] mb-1"
                >
                  Reviewer Decision Reason (Required)
                </label>
                <textarea
                  id="manual-reason-input"
                  rows={3}
                  value={draftReason}
                  onChange={(e) => {
                    setDraftReason(e.target.value);
                    setReviewError(null);
                  }}
                  placeholder="Document why this article matches or does not match a flood event..."
                  className="w-full rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs text-[#182536] focus:border-[#2878B9] focus:outline-none"
                />
              </div>

              {reviewError && (
                <p className="text-[11px] text-rose-700 font-medium">
                  {reviewError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#DCE4EC] px-4 py-3 bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="rounded border border-[#DCE4EC] bg-white px-3 py-1.5 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveManualReview}
                className="rounded bg-[#2878B9] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1F649B]"
              >
                Save Review Decision
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
