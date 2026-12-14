'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Copy,
  Trash2,
  Eye,
  X,
  ExternalLink,
  BellRing,
} from 'lucide-react';
import Link from 'next/link';
import { useSimulation } from '@/components/shared/SimulationProvider';
import { DeliveryStatusBadge, SeverityBadge } from '@/components/shared/Badges';
import { PageHeader } from '@/components/shared/PageHeader';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { GeneratedAlert } from '@/types/alert';
import { SeverityLevel } from '@/types/event';
import { formatDateTime } from '@/lib/utils/date';

export default function AlertHistoryPage() {
  const { state, deleteAlert, pushToast } = useSimulation();
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | SeverityLevel>(
    'ALL'
  );
  const [locationFilter, setLocationFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [inspectAlert, setInspectAlert] = useState<GeneratedAlert | null>(null);
  const [pendingDeleteAlert, setPendingDeleteAlert] =
    useState<GeneratedAlert | null>(null);

  const uniqueLocations = useMemo(
    () =>
      Array.from(
        new Set(state.alerts.map((a) => `${a.district}, ${a.state}`))
      ).sort(),
    [state.alerts]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.alerts.filter((a) => {
      if (severityFilter !== 'ALL' && a.severity !== severityFilter) return false;
      if (
        locationFilter !== 'ALL' &&
        `${a.district}, ${a.state}` !== locationFilter
      )
        return false;
      if (dateFilter && a.createdAt.slice(0, 10) !== dateFilter) return false;
      if (!q) return true;
      return (
        a.id.toLowerCase().includes(q) ||
        a.affectedLocation.toLowerCase().includes(q) ||
        a.district.toLowerCase().includes(q) ||
        a.state.toLowerCase().includes(q) ||
        a.title.toLowerCase().includes(q)
      );
    });
  }, [state.alerts, search, severityFilter, locationFilter, dateFilter]);

  const getDeliveriesForAlert = (alertId: string) =>
    state.deliveries.filter((d) => d.alertId === alertId);

  const getDeliverySummaryForAlert = (alertId: string) => {
    const matching = getDeliveriesForAlert(alertId);
    if (matching.length === 0) return 'Not sent (Draft)';
    const delivered = matching.filter(
      (d) => d.status === 'Delivered (Simulated)'
    ).length;
    const failed = matching.filter(
      (d) => d.status === 'Failed (Simulated)'
    ).length;
    if (failed > 0) {
      return `${delivered} delivered, ${failed} failed (sim)`;
    }
    return `${delivered} delivered (simulated)`;
  };

  const handleCopy = async (alert: GeneratedAlert) => {
    const text =
      alert.editedBody ||
      alert.translations[alert.language]?.text ||
      alert.translations.en?.text ||
      alert.summary;
    await navigator.clipboard.writeText(text);
    pushToast({
      type: 'info',
      title: `Copied ${alert.id}`,
    });
  };

  const inspectDeliveries = inspectAlert
    ? getDeliveriesForAlert(inspectAlert.id)
    : [];

  return (
    <div>
      <PageHeader
        title="Alert History"
        description="Operational audit log of generated alerts and their simulated delivery outcomes."
        actions={
          <Link
            href="/alerts"
            className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1F649B]"
          >
            <BellRing className="h-3.5 w-3.5" />
            Generate Alert
          </Link>
        }
      />

      <div className="space-y-4">
        {/* Compact Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 rounded-md border border-[#DCE4EC] bg-white p-3">
          <div className="relative lg:col-span-2">
            <label htmlFor="history-search" className="sr-only">
              Search alert history
            </label>
            <Search className="h-3.5 w-3.5 text-[#526174] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="history-search"
              type="text"
              placeholder="Search alert ID, location, title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded border border-[#DCE4EC] pl-8 pr-3 py-1.5 text-xs text-[#182536]"
            />
          </div>

          <select
            aria-label="Filter by location"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-xs text-[#182536]"
          >
            <option value="ALL">All locations</option>
            {uniqueLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by severity"
            value={severityFilter}
            onChange={(e) =>
              setSeverityFilter(e.target.value as 'ALL' | SeverityLevel)
            }
            className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-xs text-[#182536]"
          >
            <option value="ALL">All severities</option>
            <option value="Severe">Severe</option>
            <option value="High">High</option>
            <option value="Moderate">Moderate</option>
            <option value="Low">Low</option>
          </select>

          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full rounded border border-[#DCE4EC] bg-white px-2.5 py-1.5 text-xs text-[#182536]"
            />
            {(search ||
              severityFilter !== 'ALL' ||
              locationFilter !== 'ALL' ||
              dateFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSeverityFilter('ALL');
                  setLocationFilter('ALL');
                  setDateFilter('');
                }}
                className="text-xs text-[#526174] hover:text-[#182536] underline shrink-0"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Operational History Table */}
        <section className="rounded-md border border-[#DCE4EC] bg-white overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <div className="text-sm font-medium text-[#182536]">
                No simulated alerts recorded yet.
              </div>
              <p className="text-xs text-[#526174]">
                Generate an alert in the AI Agent Workspace or Alert Generator to inspect historical entries here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[#DCE4EC] bg-[#F3F5F8] text-[#526174] text-[12px]">
                    <th className="py-2.5 px-4 font-medium">Alert ID</th>
                    <th className="py-2.5 px-3 font-medium">Location</th>
                    <th className="py-2.5 px-3 font-medium">Severity</th>
                    <th className="py-2.5 px-3 font-medium">Generated time</th>
                    <th className="py-2.5 px-3 font-medium">Language</th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      Recipients
                    </th>
                    <th className="py-2.5 px-3 font-medium">
                      Simulated delivery result
                    </th>
                    <th className="py-2.5 px-4 font-medium text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4EC]">
                  {filtered.map((alert) => {
                    const deliveries = getDeliveriesForAlert(alert.id);
                    return (
                      <tr
                        key={alert.id}
                        onClick={() => setInspectAlert(alert)}
                        className="cursor-pointer hover:bg-[#EAF2F9]/50 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono text-xs text-[#182536] whitespace-nowrap">
                          {alert.id}
                          <div className="text-[11px] font-sans text-[#526174]">
                            {alert.generatedBy === 'groq' ? 'Groq LLM' : 'Fallback'}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-[#182536]">
                            {alert.affectedLocation}
                          </div>
                          <div className="text-[12px] text-[#526174]">
                            {alert.district}, {alert.state}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <SeverityBadge severity={alert.severity} />
                        </td>
                        <td className="py-3 px-3 text-[#526174] tabular-nums whitespace-nowrap">
                          {formatDateTime(alert.createdAt)}
                        </td>
                        <td className="py-3 px-3 uppercase font-medium text-[#182536]">
                          {alert.language}
                        </td>
                        <td className="py-3 px-3 text-right text-[#182536] tabular-nums">
                          {deliveries.length}
                        </td>
                        <td className="py-3 px-3 text-[#182536] whitespace-nowrap">
                          {getDeliverySummaryForAlert(alert.id)}
                        </td>
                        <td
                          className="py-3 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setInspectAlert(alert)}
                              className="rounded border border-[#DCE4EC] bg-white p-1.5 text-[#2878B9] hover:bg-[#EAF2F9]"
                              title="View alert details"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopy(alert)}
                              className="rounded border border-[#DCE4EC] bg-white p-1.5 text-[#182536] hover:bg-[#F3F5F8]"
                              title="Copy message"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteAlert(alert)}
                              className="rounded border border-[#DCE4EC] bg-white p-1.5 text-red-700 hover:bg-red-50"
                              title="Delete alert"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Detailed View Modal */}
      {inspectAlert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-detail-title"
          className="fixed inset-0 z-50 bg-[#14243A]/60 flex items-center justify-center p-4"
          onClick={() => setInspectAlert(null)}
        >
          <div
            className="bg-white rounded-md border border-[#DCE4EC] max-w-2xl w-full max-h-[86vh] overflow-y-auto p-6 space-y-4 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#DCE4EC] pb-3">
              <div>
                <div className="text-xs font-mono text-[#526174]">
                  {inspectAlert.id} · Event {inspectAlert.eventId}
                </div>
                <h2
                  id="history-detail-title"
                  className="text-base font-semibold text-[#182536] mt-0.5"
                >
                  {inspectAlert.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectAlert(null)}
                className="p-1.5 rounded text-[#526174] hover:bg-[#F3F5F8]"
                aria-label="Close alert details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[#526174]">
                Original message text ({inspectAlert.language.toUpperCase()})
              </div>
              <pre className="rounded border border-[#DCE4EC] bg-[#F3F5F8] p-3.5 text-xs font-sans whitespace-pre-wrap leading-relaxed text-[#182536] max-h-60 overflow-y-auto">
                {inspectAlert.editedBody ||
                  inspectAlert.translations[inspectAlert.language]?.text ||
                  inspectAlert.summary}
              </pre>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-[#526174]">
                Simulated delivery log ({inspectDeliveries.length})
              </div>
              {inspectDeliveries.length === 0 ? (
                <p className="text-xs text-[#526174]">
                  No WhatsApp simulations executed for this alert.
                </p>
              ) : (
                <div className="divide-y divide-[#DCE4EC] border border-[#DCE4EC] rounded overflow-hidden text-xs">
                  {inspectDeliveries.map((del) => (
                    <div
                      key={del.id}
                      className="p-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-medium text-[#182536]">
                          {del.recipientName}
                        </span>
                        <span className="text-[#526174] ml-2">
                          {del.recipientLocation} ({del.language.toUpperCase()})
                        </span>
                      </div>
                      <div className="flex items-center gap-2 tabular-nums">
                        <span className="text-[11px] text-[#526174]">
                          {formatDateTime(del.timestamp)}
                        </span>
                        <DeliveryStatusBadge status={del.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="text-xs space-y-1 pt-2 border-t border-[#DCE4EC]">
              <div className="font-medium text-[#526174]">
                Source references
              </div>
              {inspectAlert.sourceReferences.map((s, idx) => (
                <div key={idx} className="text-[#182536] flex items-center gap-2">
                  <span>{s.name}</span>
                  {s.url && (
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#2878B9] hover:underline"
                    >
                      {s.url} <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteAlert)}
        title="Delete simulated alert?"
        description={
          pendingDeleteAlert
            ? `Remove ${pendingDeleteAlert.id} (${pendingDeleteAlert.affectedLocation}) from session history?`
            : ''
        }
        confirmLabel="Delete alert"
        onConfirm={() => {
          if (pendingDeleteAlert) {
            deleteAlert(pendingDeleteAlert.id);
            pushToast({
              type: 'info',
              title: 'Deleted simulated alert',
              description: pendingDeleteAlert.id,
            });
          }
          setPendingDeleteAlert(null);
        }}
        onCancel={() => setPendingDeleteAlert(null)}
      />
    </div>
  );
}
