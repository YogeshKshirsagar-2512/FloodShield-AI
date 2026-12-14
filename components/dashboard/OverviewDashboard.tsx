'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BellRing,
  Waves,
  UploadCloud,
} from 'lucide-react';
import { useSimulation } from '@/components/shared/SimulationProvider';
import { SeverityBadge } from '@/components/shared/Badges';
import { formatDate, formatDateTime } from '@/lib/utils/date';

const WORKFLOW_STAGES = [
  {
    step: '01',
    title: 'Data Collection',
    detail: 'CSV upload or simulated authority feeds',
    href: '/data-sources',
  },
  {
    step: '02',
    title: 'Flood Filtering',
    detail: 'Exclude non-flood hazards & duplicates',
    href: '/dataset',
  },
  {
    step: '03',
    title: 'Data Processing',
    detail: 'Normalize records & compute 0–100 score',
    href: '/events',
  },
  {
    step: '04',
    title: 'AI Analysis',
    detail: 'Inspect structured context via Groq or fallback',
    href: '/agent',
  },
  {
    step: '05',
    title: 'Alert Generation',
    detail: 'Draft & translate precautionary notices',
    href: '/alerts',
  },
  {
    step: '06',
    title: 'WhatsApp Simulation',
    detail: 'Preview free area-resident message delivery',
    href: '/whatsapp',
  },
];

export function OverviewDashboard() {
  const { state, integrationStatus, setSelectedEventId } = useSimulation();

  const activeSimulatedCount = state.events.filter(
    (e) => e.status !== 'Resolved (Simulated)'
  ).length;

  const activeSourcesCount = state.sources.filter(
    (s) => s.status === 'Simulated Active'
  ).length;

  const totalDatasetRows =
    state.importSummaries.length > 0
      ? state.importSummaries.reduce((acc, s) => acc + s.totalRows, 0) + 18
      : state.events.length;

  const groqConfigured = Boolean(integrationStatus?.groq.configured);
  const groqActive = groqConfigured && state.settings.llmProvider === 'groq';

  const metrics = [
    {
      label: 'Dataset records',
      value: totalDatasetRows,
      note: 'Baseline + CSV',
    },
    {
      label: 'Flood events',
      value: state.events.length,
      note: 'Flood-filtered',
    },
    {
      label: 'Active simulated',
      value: activeSimulatedCount,
      note: `${state.events.filter((e) => e.severity === 'Severe').length} severe`,
    },
    {
      label: 'Alerts generated',
      value: state.alerts.length,
      note: 'This session',
    },
    {
      label: 'Simulated deliveries',
      value: state.deliveries.length,
      note: 'Local WhatsApp sim',
    },
    {
      label: 'Data sources',
      value: `${activeSourcesCount}/${state.sources.length}`,
      note: 'Active demo feeds',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Compact Operational Introduction */}
      <section className="border-b border-[#DCE4EC] pb-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[24px] font-semibold tracking-tight text-[#182536]">
                FloodShield AI
              </h1>
              <span className="inline-flex items-center rounded border border-[#DCE4EC] bg-[#EAF2F9] px-2 py-0.5 text-[11px] font-medium text-[#2878B9]">
                Simulation Mode
              </span>
            </div>
            <p className="text-[13px] text-[#526174] max-w-2xl">
              Flood monitoring and alert simulation. Review demonstration flood records, run grounded AI analysis, and test WhatsApp precautionary notices for area residents.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3.5 py-2 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8] transition-colors"
            >
              <Waves className="h-3.5 w-3.5 text-[#2878B9]" />
              Explore Flood Events
            </Link>
            <Link
              href="/alerts"
              className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1F649B] transition-colors"
            >
              <BellRing className="h-3.5 w-3.5" />
              Generate Alert
            </Link>
          </div>
        </div>

        {/* Helpful contextual prompt before a CSV dataset is uploaded */}
        {state.importSummaries.length === 0 && (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded border border-[#DCE4EC] bg-[#EAF2F9] px-3.5 py-2.5 text-xs text-[#182536]">
            <span>
              Using 18 synthetic demonstration flood records. Upload a Kaggle or regional CSV dataset to test flood-only filtering on custom data.
            </span>
            <Link
              href="/dataset"
              className="inline-flex items-center gap-1.5 font-medium text-[#2878B9] hover:underline shrink-0"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              Upload CSV Dataset
            </Link>
          </div>
        )}
      </section>

      {/* Unified Horizontal Key Statistics Strip */}
      <section
        aria-label="Key monitoring statistics"
        className="rounded-md border border-[#DCE4EC] bg-white grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE4EC]"
      >
        {metrics.map((m) => (
          <div key={m.label} className="px-4 py-3.5">
            <div className="text-[12px] text-[#526174]">{m.label}</div>
            <div className="text-[22px] font-semibold text-[#182536] tabular-nums mt-0.5 leading-tight">
              {m.value}
            </div>
            <div className="text-[11px] text-[#526174] mt-0.5">{m.note}</div>
          </div>
        ))}
      </section>

      {/* Main Operational Split: Flood Event Overview + Activity & Integrations */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Flood Event Overview Table */}
        <section
          aria-labelledby="overview-events-heading"
          className="xl:col-span-8 rounded-md border border-[#DCE4EC] bg-white overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[#DCE4EC] flex items-center justify-between gap-2">
            <div>
              <h2
                id="overview-events-heading"
                className="text-[15px] font-semibold text-[#182536]"
              >
                Flood-event overview
              </h2>
              <p className="text-[12px] text-[#526174]">
                Latest simulated records ordered by pipeline ingestion
              </p>
            </div>
            <Link
              href="/events"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2878B9] hover:underline"
            >
              View all events <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#DCE4EC] bg-[#F3F5F8] text-[#526174] text-[12px]">
                  <th className="py-2.5 px-4 font-medium">Location</th>
                  <th className="py-2.5 px-3 font-medium">State</th>
                  <th className="py-2.5 px-3 font-medium">Severity</th>
                  <th className="py-2.5 px-3 font-medium">Event date</th>
                  <th className="py-2.5 px-3 font-medium">Source</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4EC]">
                {state.events.slice(0, 7).map((ev) => (
                  <tr
                    key={ev.id}
                    className="hover:bg-[#EAF2F9]/45 transition-colors"
                  >
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <div className="font-medium text-[#182536]">
                        {ev.location}
                      </div>
                      <div className="text-[11px] text-[#526174]">
                        {ev.district}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-[#182536] whitespace-nowrap">
                      {ev.state}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <SeverityBadge severity={ev.severity} />
                    </td>
                    <td className="py-2.5 px-3 text-[#526174] tabular-nums whitespace-nowrap">
                      {formatDate(ev.eventDate)}
                    </td>
                    <td className="py-2.5 px-3 text-[#526174] max-w-[150px]">
                      <div className="truncate">{ev.sourceName}</div>
                    </td>
                    <td className="py-2.5 px-3 text-[12px] text-[#526174] whitespace-nowrap">
                      {ev.status}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <Link
                        href="/events"
                        onClick={() => setSelectedEventId(ev.id)}
                        className="text-xs font-medium text-[#2878B9] hover:underline"
                      >
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: Recent System Activity + Integration Status */}
        <div className="xl:col-span-4 space-y-5">
          {/* Activity Timeline */}
          <section
            aria-labelledby="overview-activity-heading"
            className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-[#DCE4EC] pb-2.5">
              <h2
                id="overview-activity-heading"
                className="text-[15px] font-semibold text-[#182536]"
              >
                Recent system activity
              </h2>
              <span className="text-[11px] text-[#526174] tabular-nums">
                {state.activities.length} entries
              </span>
            </div>

            <div className="max-h-[300px] overflow-y-auto pr-1 space-y-3">
              {state.activities.slice(0, 8).map((act) => (
                <div
                  key={act.id}
                  className="relative pl-4 border-l border-[#DCE4EC] pb-1 last:pb-0"
                >
                  <span className="absolute -left-[4px] top-1.5 h-1.5 w-1.5 rounded-full bg-[#2878B9]" />
                  <div className="text-[12px] font-medium text-[#182536]">
                    {act.title}
                  </div>
                  <p className="text-[12px] text-[#526174] mt-0.5 leading-snug">
                    {act.description}
                  </p>
                  <div className="text-[11px] text-[#526174]/80 tabular-nums mt-0.5">
                    {formatDateTime(act.timestamp)}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Compact Integration Status List */}
          <section
            aria-labelledby="overview-integrations-heading"
            className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <h2
                id="overview-integrations-heading"
                className="text-[14px] font-semibold text-[#182536]"
              >
                Integration status
              </h2>
              <Link
                href="/settings"
                className="text-[12px] text-[#2878B9] hover:underline"
              >
                Settings
              </Link>
            </div>

            <dl className="divide-y divide-[#DCE4EC] text-xs">
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="text-[#526174]">Groq LLM</dt>
                <dd
                  className={`font-medium ${
                    groqActive ? 'text-emerald-700' : 'text-[#182536]'
                  }`}
                >
                  {groqActive
                    ? 'Connected'
                    : groqConfigured
                    ? 'Fallback selected'
                    : 'Not configured (Fallback)'}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="text-[#526174]">n8n workflow</dt>
                <dd className="text-[#526174]">Not connected</dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="text-[#526174]">WhatsApp</dt>
                <dd className="font-medium text-[#087B68]">
                  Local simulator active
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      {/* Disaster-Alert Simulation Pipeline (Horizontal Stepper) */}
      <section
        aria-labelledby="overview-workflow-heading"
        className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="overview-workflow-heading"
              className="text-[15px] font-semibold text-[#182536]"
            >
              Disaster-alert workflow
            </h2>
            <p className="text-[12px] text-[#526174]">
              End-to-end academic pipeline from raw source records to local WhatsApp simulation.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE4EC] border border-[#DCE4EC] rounded overflow-hidden">
          {WORKFLOW_STAGES.map((stage) => (
            <Link
              key={stage.step}
              href={stage.href}
              className="group p-3 bg-[#F3F5F8]/50 hover:bg-[#EAF2F9] transition-colors flex flex-col justify-between focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#2878B9]"
            >
              <div>
                <div className="text-[11px] font-mono text-[#2878B9]">
                  {stage.step}
                </div>
                <div className="text-[13px] font-semibold text-[#182536] group-hover:text-[#2878B9] mt-0.5">
                  {stage.title}
                </div>
                <p className="text-[12px] text-[#526174] mt-1 leading-snug">
                  {stage.detail}
                </p>
              </div>
              <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#2878B9]">
                Open <ArrowRight className="h-3 w-3" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
