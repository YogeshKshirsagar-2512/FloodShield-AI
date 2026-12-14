'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Play,
  Loader2,
  Plus,
  ExternalLink,
  X,
} from 'lucide-react';
import { useSimulation } from '@/components/shared/SimulationProvider';
import { DataSourceItem } from '@/types/source';
import { PageHeader } from '@/components/shared/PageHeader';
import { formatDateTime } from '@/lib/utils/date';

const CATEGORY_GROUPS = [
  { id: 'ALL', label: 'All sources' },
  {
    id: 'GOV',
    label: 'Government & authorities',
    matches: [
      'National Disaster Authority',
      'State Disaster Authority',
      'Hydrological Agency',
    ],
  },
  {
    id: 'WEATHER',
    label: 'Weather',
    matches: ['Meteorological Agency'],
  },
  {
    id: 'NEWS',
    label: 'News feeds',
    matches: ['News Website (Simulated)'],
  },
  {
    id: 'CUSTOM',
    label: 'Registered URLs',
    matches: ['Custom Registered URL'],
  },
];

export default function DataSourcesPage() {
  const {
    state,
    integrationStatus,
    simulateSourceMonitoring,
    registerCustomSource,
    toggleSourceStatus,
    pushToast,
  } = useSimulation();

  const [categoryTab, setCategoryTab] = useState('ALL');
  const [monitoringStep, setMonitoringStep] = useState<string | null>(null);
  const [monitoringLog, setMonitoringLog] = useState<string[]>([]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newCategory, setNewCategory] = useState<DataSourceItem['category']>(
    'Custom Registered URL'
  );

  const filteredSources = useMemo(() => {
    if (categoryTab === 'ALL') return state.sources;
    const group = CATEGORY_GROUPS.find((g) => g.id === categoryTab);
    if (!group || !group.matches) return state.sources;
    return state.sources.filter((s) => group.matches!.includes(s.category));
  }, [state.sources, categoryTab]);

  const recentSourceLogs = state.activities.filter(
    (a) => a.type === 'source_monitored' || a.type === 'event_detected'
  );

  const handleSimulateMonitoring = async () => {
    const activeSources = state.sources.filter(
      (s) => s.status === 'Simulated Active'
    );
    const logs: string[] = [];
    for (const src of activeSources.slice(0, 4)) {
      const msg = `Checking predefined demo feed: ${src.name}`;
      setMonitoringStep(msg);
      logs.push(msg);
      setMonitoringLog([...logs]);
      await new Promise((r) => setTimeout(r, 280));
    }

    const filterMsg =
      'Extracting locations, dates, and applying flood-only filter...';
    setMonitoringStep(filterMsg);
    logs.push(filterMsg);
    setMonitoringLog([...logs]);
    await new Promise((r) => setTimeout(r, 320));

    const result = await simulateSourceMonitoring();
    setMonitoringStep(null);
    logs.push(
      `Completed: added ${result.addedCount} flood record(s); excluded ${result.excludedCount} non-flood or duplicate item(s).`
    );
    setMonitoringLog([...logs]);

    pushToast({
      type: result.addedCount > 0 ? 'success' : 'info',
      title: 'Simulated source check finished',
      description:
        result.addedCount > 0
          ? `Added ${result.addedCount} predefined flood record(s); excluded ${result.excludedCount} non-flood/duplicate item(s).`
          : 'Predefined demo records are already in the pipeline.',
    });
  };

  const handleRegisterSource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newUrl.trim()) return;
    registerCustomSource(newName, newUrl, newCategory);
    pushToast({
      type: 'info',
      title: 'Source registered',
      description:
        'Saved as a configuration placeholder for future n8n automation. No live scraping performed.',
    });
    setNewName('');
    setNewUrl('');
    setAddModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Data Sources"
        description="Manage and demonstrate how flood-related information can be collected from trusted information sources."
        actions={
          <>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-1.5 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8]"
            >
              <Plus className="h-3.5 w-3.5 text-[#526174]" />
              Add Source
            </button>
            <button
              type="button"
              disabled={monitoringStep !== null}
              onClick={handleSimulateMonitoring}
              className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1F649B] disabled:opacity-60"
            >
              {monitoringStep ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              Simulate Monitoring
            </button>
          </>
        }
      />

      <div className="space-y-5">
        {/* Category Tabs + View Collected Records */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_GROUPS.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => setCategoryTab(group.id)}
                className={`rounded border px-3 py-1.5 text-xs transition-colors ${
                  categoryTab === group.id
                    ? 'border-[#2878B9] bg-[#EAF2F9] text-[#2878B9] font-medium'
                    : 'border-[#DCE4EC] bg-white text-[#526174] hover:text-[#182536]'
                }`}
              >
                {group.label}
              </button>
            ))}
          </div>

          <Link
            href="/events"
            className="text-xs font-medium text-[#2878B9] hover:underline"
          >
            View collected records →
          </Link>
        </div>

        {/* Clean Source Management Table */}
        <section className="rounded-md border border-[#DCE4EC] bg-white overflow-hidden">
          {filteredSources.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#526174]">
              No sources in this category. Use <strong>Add Source</strong> to register a placeholder URL.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[#DCE4EC] bg-[#F3F5F8] text-[#526174] text-[12px]">
                    <th className="py-2.5 px-4 font-medium">Source</th>
                    <th className="py-2.5 px-3 font-medium">Category</th>
                    <th className="py-2.5 px-3 font-medium">Monitoring status</th>
                    <th className="py-2.5 px-3 font-medium">Last checked</th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      Records collected
                    </th>
                    <th className="py-2.5 px-4 font-medium text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4EC]">
                  {filteredSources.map((src) => (
                    <tr
                      key={src.id}
                      className="hover:bg-[#F3F5F8]/70 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#182536]">
                          {src.name}
                        </div>
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-[#2878B9] hover:underline max-w-[260px] truncate mt-0.5"
                        >
                          <span className="truncate">{src.url}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </td>
                      <td className="py-3 px-3 text-[#526174] whitespace-nowrap">
                        {src.category}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${
                            src.status === 'Simulated Active'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : src.status === 'Registered (Not Scraped)'
                              ? 'border-[#C5DBFC] bg-[#EAF2F9] text-[#2878B9]'
                              : 'border-[#DCE4EC] bg-[#F3F5F8] text-[#526174]'
                          }`}
                        >
                          {src.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#526174] tabular-nums whitespace-nowrap">
                        {src.lastCheckedAt
                          ? formatDateTime(src.lastCheckedAt)
                          : 'Never'}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-[#182536] tabular-nums">
                        {src.recordsCollected}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {src.status !== 'Registered (Not Scraped)' ? (
                          <button
                            type="button"
                            onClick={() => toggleSourceStatus(src.id)}
                            className="rounded border border-[#DCE4EC] bg-white px-2.5 py-1 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8]"
                          >
                            {src.status === 'Simulated Active'
                              ? 'Pause'
                              : 'Enable'}
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#526174]">
                            Placeholder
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

        {/* Bottom Split: Simulated Source Checks Activity + Future n8n Note */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-7 rounded-md border border-[#DCE4EC] bg-white p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#DCE4EC] pb-2">
              <h2 className="text-[14px] font-semibold text-[#182536]">
                Recent simulated source checks
              </h2>
              <span className="text-[11px] text-[#526174]">
                Predefined demo feed (not live web scraping)
              </span>
            </div>

            {monitoringStep && (
              <div className="rounded border border-[#C5DBFC] bg-[#EAF2F9] px-3 py-2 text-xs text-[#182536] flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2878B9]" />
                <span>{monitoringStep}</span>
              </div>
            )}

            {monitoringLog.length > 0 && (
              <div className="rounded border border-[#DCE4EC] bg-[#F3F5F8] p-3 space-y-1 text-xs font-mono text-[#182536]">
                {monitoringLog.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            )}

            <div className="divide-y divide-[#DCE4EC] text-xs">
              {recentSourceLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="py-2 flex items-start justify-between gap-3">
                  <div>
                    <div className="font-medium text-[#182536]">{log.title}</div>
                    <div className="text-[#526174]">{log.description}</div>
                  </div>
                  <span className="text-[11px] text-[#526174] tabular-nums shrink-0">
                    {formatDateTime(log.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="lg:col-span-5 rounded-md border border-[#DCE4EC] bg-white p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-[#182536]">
                Planned automation
              </h2>
              <span className="text-[11px] text-[#526174]">
                {integrationStatus?.n8n.connected
                  ? 'Connected'
                  : 'n8n: Not connected'}
              </span>
            </div>
            <p className="text-[#526174] leading-relaxed">
              Future n8n integration will automate source monitoring and data collection via{' '}
              <code className="bg-[#F3F5F8] border border-[#DCE4EC] px-1 py-0.5 rounded">
                N8N_WEBHOOK_URL
              </code>
              .
            </p>
            <div className="rounded border border-[#DCE4EC] bg-[#F3F5F8] p-3 text-[11px] text-[#526174] leading-relaxed">
              Scheduled Trigger → News/Data Collection → Data Cleaning → Flood Filtering → AI Analysis → Alert Generation → WhatsApp Delivery
            </div>
            <p className="text-[11px] text-[#526174]">
              In this demonstration, clicking <strong>Simulate Monitoring</strong> loads predefined sample items and never attempts to scrape or bypass restricted websites.
            </p>
          </section>
        </div>
      </div>

      {/* Add Source Modal */}
      {addModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-source-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14243A]/60 p-4"
          onClick={() => setAddModalOpen(false)}
        >
          <form
            onSubmit={handleRegisterSource}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-md border border-[#DCE4EC] bg-white p-5 shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#DCE4EC] pb-3">
              <h3
                id="add-source-title"
                className="text-sm font-semibold text-[#182536]"
              >
                Add monitoring source
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1 rounded text-[#526174] hover:bg-[#F3F5F8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-[#526174]">
              Registers a source URL configuration placeholder for future automated collection. No live scraping occurs.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-[#182536] mb-1">
                  Source name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Maharashtra SDMA Bulletin"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full rounded border border-[#DCE4EC] px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium text-[#182536] mb-1">
                  Website URL
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://example.gov.in/flood-bulletins"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="w-full rounded border border-[#DCE4EC] px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium text-[#182536] mb-1">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(e.target.value as DataSourceItem['category'])
                  }
                  className="w-full rounded border border-[#DCE4EC] px-3 py-2 bg-white"
                >
                  <option value="Custom Registered URL">
                    Custom Registered URL
                  </option>
                  <option value="National Disaster Authority">
                    National Disaster Authority
                  </option>
                  <option value="Hydrological Agency">
                    Hydrological Agency
                  </option>
                  <option value="Meteorological Agency">
                    Meteorological Agency
                  </option>
                  <option value="State Disaster Authority">
                    State Disaster Authority
                  </option>
                  <option value="News Website (Simulated)">
                    News Website (Simulated)
                  </option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DCE4EC]">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded border border-[#DCE4EC] px-3 py-1.5 text-xs font-medium text-[#526174]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-[#2878B9] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1F649B]"
              >
                Save source
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
