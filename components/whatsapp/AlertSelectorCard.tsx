'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { BellRing, Search, Sparkles } from 'lucide-react';
import { GeneratedAlert } from '@/types/alert';
import { SeverityBadge } from '@/components/shared/Badges';
import { formatDateTime } from '@/lib/utils/date';

interface AlertSelectorCardProps {
  alerts: GeneratedAlert[];
  selectedAlert: GeneratedAlert | null;
  onSelectAlert: (alertId: string) => void;
  onCreateSampleAlert: () => void;
}

export function AlertSelectorCard({
  alerts,
  selectedAlert,
  onSelectAlert,
  onCreateSampleAlert,
}: AlertSelectorCardProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return alerts;
    return alerts.filter(
      (a) =>
        a.affectedLocation.toLowerCase().includes(q) ||
        a.district.toLowerCase().includes(q) ||
        a.state.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.eventId.toLowerCase().includes(q)
    );
  }, [alerts, searchQuery]);

  return (
    <section
      aria-labelledby="step-1-heading"
      className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="step-1-heading"
            className="text-[15px] font-semibold text-[#182536]"
          >
            1. Alert selection
          </h2>
          <p className="text-xs text-[#526174]">
            Choose which flood notice to test in the WhatsApp preview.
          </p>
        </div>

        {alerts.length === 0 && (
          <button
            type="button"
            onClick={onCreateSampleAlert}
            className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-[#EAF2F9] px-3 py-1.5 text-xs font-medium text-[#2878B9] hover:bg-[#DCEBFA] transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Load quick sample alert
          </button>
        )}
      </div>

      {alerts.length === 0 ? (
        <div className="rounded border border-dashed border-[#DCE4EC] bg-[#F3F5F8] p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#526174]">
          <span>No alerts generated in this session yet.</span>
          <Link
            href="/alerts"
            className="inline-flex items-center gap-1.5 font-medium text-[#2878B9] hover:underline"
          >
            <BellRing className="h-3.5 w-3.5" />
            Open Alert Generator
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-5 relative">
              <label htmlFor="alert-search" className="sr-only">
                Search alerts by location or Alert ID
              </label>
              <Search className="h-3.5 w-3.5 text-[#526174] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="alert-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search location or Alert ID..."
                className="w-full rounded border border-[#DCE4EC] bg-white pl-8 pr-3 py-1.5 text-[13px] text-[#182536] focus:border-[#2878B9] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-7">
              <label htmlFor="alert-select" className="sr-only">
                Select simulated flood alert
              </label>
              <select
                id="alert-select"
                value={selectedAlert?.id || ''}
                onChange={(e) => onSelectAlert(e.target.value)}
                className="w-full rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-[13px] text-[#182536] focus:border-[#2878B9] focus:outline-none"
              >
                {filteredAlerts.length === 0 ? (
                  <option value="">No matching alerts found</option>
                ) : (
                  filteredAlerts.map((alert) => (
                    <option key={alert.id} value={alert.id}>
                      [{alert.severity}] {alert.affectedLocation} ({alert.district}) — {alert.id}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {selectedAlert && (
            <div className="rounded border border-[#DCE4EC] bg-[#F3F5F8] p-3.5 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SeverityBadge severity={selectedAlert.severity} />
                <span className="font-mono text-[#526174]">
                  {selectedAlert.id}
                </span>
              </div>
              <div className="font-medium text-[#182536] text-[13px]">
                {selectedAlert.affectedLocation} ·{' '}
                <span className="font-normal text-[#526174]">
                  {selectedAlert.district}, {selectedAlert.state}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#526174] tabular-nums pt-1.5 border-t border-[#DCE4EC]">
                <span>
                  Interval:{' '}
                  {selectedAlert.nextUpdateIntervalLabel.replace(
                    ' (demo configuration)',
                    ''
                  )}
                </span>
                <span>Updated: {formatDateTime(selectedAlert.lastUpdated)}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
