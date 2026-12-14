'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronRight, History } from 'lucide-react';
import { ProcessingLogEntry } from '@/types/data-prep';
import { formatDateTime } from '@/lib/utils/date';

interface ProcessingHistoryPanelProps {
  entries: ProcessingLogEntry[];
}

function logBadgeClass(status: ProcessingLogEntry['status']): string {
  switch (status) {
    case 'Completed':
      return 'bg-[#EAF3F1] text-[#0D7A6E] border-[#B6DDD6]';
    case 'Needs Review':
    case 'Warning':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Failed':
    default:
      return 'bg-rose-50 text-rose-800 border-rose-200';
  }
}

export function ProcessingHistoryPanel({
  entries,
}: ProcessingHistoryPanelProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="rounded-md border border-[#DCE4EC] bg-white overflow-hidden">
      <div className="border-b border-[#DCE4EC] px-4 py-3 bg-[#F8FAFC] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#2878B9]" />
          <h3 className="text-sm font-semibold text-[#182536]">
            Processing History &amp; Audit Trail
          </h3>
        </div>
        <span className="text-xs text-[#526174]">
          {entries.length} logged operation{entries.length === 1 ? '' : 's'}
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="p-6 text-center text-xs text-[#526174]">
          No pipeline operations recorded yet. Import the raw dataset in Stage
          01 to start the audit log.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DCE4EC] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-[#526174]">
                <th className="py-2 px-3 w-8"></th>
                <th className="py-2 px-3">Operation</th>
                <th className="py-2 px-3 whitespace-nowrap">Timestamp</th>
                <th className="py-2 px-3 text-right whitespace-nowrap">
                  Input
                </th>
                <th className="py-2 px-3 text-right whitespace-nowrap">
                  Output
                </th>
                <th className="py-2 px-3 text-right whitespace-nowrap">
                  Issues
                </th>
                <th className="py-2 px-3 whitespace-nowrap">Status</th>
                <th className="py-2 px-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE4EC] text-xs">
              {entries.map((entry) => {
                const hasReport =
                  entry.snapshotReport &&
                  Object.keys(entry.snapshotReport).length > 0;
                const isOpen = expandedId === entry.id;
                return (
                  <React.Fragment key={entry.id}>
                    <tr
                      onClick={() =>
                        hasReport
                          ? setExpandedId(isOpen ? null : entry.id)
                          : undefined
                      }
                      className={
                        hasReport
                          ? 'hover:bg-[#F8FAFC] cursor-pointer'
                          : 'hover:bg-[#F8FAFC]'
                      }
                    >
                      <td className="py-2 px-3 text-[#526174]">
                        {hasReport &&
                          (isOpen ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          ))}
                      </td>
                      <td className="py-2 px-3 font-medium text-[#182536] whitespace-nowrap">
                        {entry.operation}
                      </td>
                      <td className="py-2 px-3 text-[#526174] whitespace-nowrap">
                        {formatDateTime(entry.timestamp)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-[#182536]">
                        {entry.inputCount}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-[#182536]">
                        {entry.outputCount}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-[#526174]">
                        {entry.issuesFound}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded border px-2 py-0.5 text-[11px] font-medium ${logBadgeClass(
                            entry.status
                          )}`}
                        >
                          {entry.status}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-[#526174] max-w-[340px]">
                        {entry.details}
                      </td>
                    </tr>

                    {isOpen && entry.snapshotReport && (
                      <tr className="bg-[#F8FAFC]">
                        <td colSpan={8} className="px-6 py-3">
                          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#526174] mb-2">
                            Operation Metrics Snapshot
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            {Object.entries(entry.snapshotReport).map(
                              ([k, v]) => (
                                <div
                                  key={`${entry.id}-${k}`}
                                  className="rounded border border-[#DCE4EC] bg-white px-2.5 py-2"
                                >
                                  <div className="text-[10px] text-[#526174]">
                                    {k}
                                  </div>
                                  <div className="text-xs font-semibold font-mono text-[#182536]">
                                    {v}
                                  </div>
                                </div>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
