'use client';

import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { DataQualityProfile, RawNewsRecord } from '@/types/data-prep';
import { useSimulation } from '@/components/shared/SimulationProvider';

interface Stage2DataQualityProps {
  rawRecords: RawNewsRecord[];
  profile: DataQualityProfile | null;
  onRunQualityAnalysis: () => void;
  onProceedToCleaning: () => void;
}

export function Stage2DataQuality({
  rawRecords,
  profile,
  onRunQualityAnalysis,
  onProceedToCleaning,
}: Stage2DataQualityProps) {
  const { hydrated } = useSimulation();
  const [selectedBucketCategory, setSelectedBucketCategory] = useState<
    string | null
  >('missing_location');

  if (rawRecords.length === 0) {
    return (
      <div className="rounded-md border border-[#DCE4EC] bg-white p-6 text-xs text-[#526174]">
        Import the raw dataset in <strong>01. Raw Data Ingestion</strong> before running data quality analysis.
      </div>
    );
  }

  const activeBucket =
    profile?.issueBuckets.find((b) => b.category === selectedBucketCategory) ||
    profile?.issueBuckets[0] ||
    null;

  const affectedRecords = activeBucket
    ? rawRecords.filter((r) =>
        activeBucket.affectedRowIndices.includes(r.rowIndex)
      )
    : [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-md border border-[#DCE4EC] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-[17px] font-semibold text-[#182536]">
            02. Data Quality Analysis
          </h2>
          <p className="text-[13px] text-[#526174] mt-0.5">
            Inspect the dataset to identify incomplete fields, missing values and data-quality issues before processing.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRunQualityAnalysis}
            className="rounded bg-[#2878B9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1F649B]"
          >
            Run Quality Analysis
          </button>
          {profile && (
            <button
              type="button"
              onClick={onProceedToCleaning}
              className="rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs font-medium text-[#2878B9] hover:bg-[#EAF2F9]"
            >
              Proceed to Cleaning →
            </button>
          )}
        </div>
      </div>

      {profile && (
        <>
          {/* Quality Summary Strip (distinguishing record counts from issue counts) */}
          <div className="rounded-md border border-[#DCE4EC] bg-white grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE4EC] tabular-nums">
            <div className="p-4">
              <div className="text-[12px] text-[#526174]">
                Total records checked
              </div>
              <div className="text-xl font-semibold text-[#182536] mt-0.5">
                {profile.totalRecordsChecked}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[12px] text-[#526174]">
                Records with missing fields
              </div>
              <div className="text-xl font-semibold text-amber-700 mt-0.5">
                {profile.recordsWithMissingFields}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[12px] text-[#526174]">
                Records without issues
              </div>
              <div className="text-xl font-semibold text-emerald-700 mt-0.5">
                {profile.recordsWithoutIssues}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[12px] text-[#526174]">
                Total detected field issues
              </div>
              <div className="text-xl font-semibold text-[#2878B9] mt-0.5">
                {profile.totalDetectedIssues}
              </div>
              <div className="text-[11px] text-[#526174]">
                Records may have multiple missing fields
              </div>
            </div>
          </div>

          {/* Missing-Value Table + Chart */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <section className="xl:col-span-7 rounded-md border border-[#DCE4EC] bg-white overflow-hidden">
              <div className="px-4 py-3 border-b border-[#DCE4EC]">
                <h3 className="text-[14px] font-semibold text-[#182536]">
                  Missing-value report (all 10 columns)
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#DCE4EC] bg-[#F3F5F8] text-[#526174]">
                      <th className="py-2 px-4 font-medium">Column</th>
                      <th className="py-2 px-3 font-medium text-right">
                        Total Records
                      </th>
                      <th className="py-2 px-3 font-medium text-right">
                        Missing Values
                      </th>
                      <th className="py-2 px-3 font-medium text-right">
                        Missing %
                      </th>
                      <th className="py-2 px-4 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE4EC] tabular-nums">
                    {profile.columnReports.map((col) => (
                      <tr key={col.column} className="hover:bg-[#F3F5F8]/60">
                        <td className="py-2 px-4 font-mono text-[#182536]">
                          {col.column}
                        </td>
                        <td className="py-2 px-3 text-right text-[#526174]">
                          {col.totalRecords}
                        </td>
                        <td className="py-2 px-3 text-right font-semibold text-[#182536]">
                          {col.missingCount}
                        </td>
                        <td className="py-2 px-3 text-right text-[#526174]">
                          {col.missingPercentage}%
                        </td>
                        <td className="py-2 px-4">
                          <span
                            className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-medium ${
                              col.status === 'High Missing Rate'
                                ? 'border-red-200 bg-red-50 text-red-800'
                                : col.status === 'Needs Attention'
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            }`}
                          >
                            {col.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Missing-Value Distribution Chart */}
            <section className="xl:col-span-5 rounded-md border border-[#DCE4EC] bg-white p-4 flex flex-col">
              <div className="mb-3">
                <h3 className="text-[14px] font-semibold text-[#182536]">
                  Missing-value distribution
                </h3>
                <p className="text-xs text-[#526174]">
                  Columns exceeding 0 missing values highlighted for cleaning
                </p>
              </div>
              <div className="h-64 w-full">
                {hydrated ? (
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart
                      data={profile.columnReports}
                      margin={{ top: 8, right: 10, left: -16, bottom: 32 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#DCE4EC" />
                      <XAxis
                        dataKey="column"
                        tick={{ fontSize: 10, fill: '#526174' }}
                        angle={-30}
                        textAnchor="end"
                        interval={0}
                      />
                      <YAxis tick={{ fontSize: 11, fill: '#526174' }} />
                      <Tooltip
                        formatter={(value) => [`${value} missing`, 'Missing']}
                      />
                      <Bar dataKey="missingCount" radius={[3, 3, 0, 0]}>
                        {profile.columnReports.map((entry) => (
                          <Cell
                            key={entry.column}
                            fill={
                              entry.missingCount >= 25
                                ? '#B91C1C'
                                : entry.missingCount > 0
                                ? '#B45309'
                                : '#2878B9'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full w-full bg-[#F3F5F8] rounded" />
                )}
              </div>
            </section>
          </div>

          {/* Interactive Data Quality Categories + Record Inspection */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <section className="xl:col-span-5 rounded-md border border-[#DCE4EC] bg-white overflow-hidden">
              <div className="px-4 py-3 border-b border-[#DCE4EC]">
                <h3 className="text-[14px] font-semibold text-[#182536]">
                  Quality issue categories (click to inspect)
                </h3>
              </div>
              <div className="divide-y divide-[#DCE4EC]">
                {profile.issueBuckets.map((bucket) => {
                  const active = activeBucket?.category === bucket.category;
                  return (
                    <button
                      key={bucket.category}
                      type="button"
                      onClick={() => setSelectedBucketCategory(bucket.category)}
                      className={`w-full text-left px-4 py-3 flex items-start justify-between gap-3 transition-colors ${
                        active ? 'bg-[#EAF2F9]' : 'hover:bg-[#F3F5F8]'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold text-[#182536]">
                          {bucket.label}
                        </div>
                        <div className="text-[11px] text-[#526174] mt-0.5">
                          {bucket.description}
                        </div>
                      </div>
                      <span className="rounded border border-[#DCE4EC] bg-white px-2 py-0.5 text-xs font-semibold text-[#182536] tabular-nums shrink-0">
                        {bucket.affectedRowIndices.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Affected Records Table */}
            <section className="xl:col-span-7 rounded-md border border-[#DCE4EC] bg-white overflow-hidden">
              <div className="px-4 py-3 border-b border-[#DCE4EC] flex items-center justify-between">
                <h3 className="text-[14px] font-semibold text-[#182536]">
                  {activeBucket?.label} ({affectedRecords.length} record
                  {affectedRecords.length === 1 ? '' : 's'})
                </h3>
              </div>

              {affectedRecords.length === 0 ? (
                <div className="p-6 text-xs text-[#526174]">
                  No records affected by this quality category.
                </div>
              ) : (
                <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-[#F3F5F8]">
                      <tr className="border-b border-[#DCE4EC] text-[#526174]">
                        <th className="py-2 px-3 font-medium">Row</th>
                        <th className="py-2 px-3 font-medium">Source</th>
                        <th className="py-2 px-3 font-medium">Title</th>
                        <th className="py-2 px-3 font-medium">Summary</th>
                        <th className="py-2 px-3 font-medium">Location</th>
                        <th className="py-2 px-3 font-medium">Disaster Type</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE4EC]">
                      {affectedRecords.map((r) => (
                        <tr key={r.rowIndex} className="hover:bg-[#F3F5F8]/60">
                          <td className="py-2 px-3 tabular-nums text-[#526174]">
                            {r.rowIndex}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap text-[#182536]">
                            {r.source}
                          </td>
                          <td className="py-2 px-3 max-w-[200px] truncate text-[#182536]">
                            {r.title}
                          </td>
                          <td className="py-2 px-3 max-w-[160px] truncate">
                            {r.summary.trim() || (
                              <span className="text-amber-700 italic">
                                (missing)
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            {r.location.trim() || (
                              <span className="text-amber-700 italic">
                                (missing)
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            {r.disaster_type.trim() || (
                              <span className="text-amber-700 italic">
                                (missing)
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
