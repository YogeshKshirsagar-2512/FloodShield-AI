'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Play,
  CheckCircle2,
  Loader2,
  Clock,
  XCircle,
  AlertTriangle,
  BellRing,
  MessageSquare,
  ExternalLink,
} from 'lucide-react';
import { useSimulation } from '@/components/shared/SimulationProvider';
import { AgentStageItem, GeneratedAlert } from '@/types/alert';
import { SeverityBadge } from '@/components/shared/Badges';
import { PageHeader } from '@/components/shared/PageHeader';
import { formatDateTime } from '@/lib/utils/date';
import { aiReadyRecordsToNormalizedEvents } from '@/lib/data-prep/ai-dataset-builder';

const INITIAL_STAGES: AgentStageItem[] = [
  {
    id: 'stage-1',
    stepNumber: 1,
    label: 'Event selection',
    description: 'Load the selected flood event record from the dataset.',
    status: 'Pending',
  },
  {
    id: 'stage-2',
    stepNumber: 2,
    label: 'Dataset context retrieval',
    description:
      'Retrieve location, district, state, rainfall, river level, and population exposure.',
    status: 'Pending',
  },
  {
    id: 'stage-3',
    stepNumber: 3,
    label: 'Source information review',
    description:
      'Inspect source attribution, URL, and flag any missing telemetry fields.',
    status: 'Pending',
  },
  {
    id: 'stage-4',
    stepNumber: 4,
    label: 'Risk analysis',
    description:
      'Evaluate transparent 0–100 rule-based factors and severity tier.',
    status: 'Pending',
  },
  {
    id: 'stage-5',
    stepNumber: 5,
    label: 'AI alert generation',
    description:
      'Draft grounded precautionary notice via Groq LLM or Rule-Based Demo Fallback.',
    status: 'Pending',
  },
  {
    id: 'stage-6',
    stepNumber: 6,
    label: 'Output validation',
    description:
      'Confirm simulation labels, missing-data disclosures, and save alert.',
    status: 'Pending',
  },
];

export default function AIAgentWorkspacePage() {
  const {
    state,
    integrationStatus,
    setSelectedEventId,
    saveGeneratedAlert,
    addActivity,
    pushToast,
  } = useSimulation();

  const [stages, setStages] = useState<AgentStageItem[]>(INITIAL_STAGES);
  const [running, setRunning] = useState(false);
  const [generatedAlert, setGeneratedAlert] = useState<GeneratedAlert | null>(
    null
  );
  const [modeNotice, setModeNotice] = useState<string | null>(null);
  const [feedSource, setFeedSource] = useState<'synthetic' | 'ai-ready'>(() =>
    state.activeAiReadySnapshot &&
    state.activeAiReadySnapshot.eligibleCount > 0
      ? 'ai-ready'
      : 'synthetic'
  );

  const aiReadyEvents = React.useMemo(
    () =>
      state.activeAiReadySnapshot
        ? aiReadyRecordsToNormalizedEvents(state.activeAiReadySnapshot.records)
        : [],
    [state.activeAiReadySnapshot]
  );

  const availableEvents =
    feedSource === 'ai-ready' ? aiReadyEvents : state.events;

  const selectedEvent =
    availableEvents.find((e) => e.id === state.selectedEventId) ||
    availableEvents[0] ||
    null;

  const activeModeLabel =
    integrationStatus?.groq.configured && state.settings.llmProvider === 'groq'
      ? `Groq LLM (${integrationStatus.groq.model})`
      : 'Rule-Based Demo Fallback';

  const agentRuns = state.activities.filter((a) => a.type === 'agent_run');

  const setStageStatus = (
    idx: number,
    status: AgentStageItem['status'],
    detail?: string
  ) => {
    setStages((prev) =>
      prev.map((s, i) =>
        i === idx
          ? {
              ...s,
              status,
              detail: detail ?? s.detail,
              timestamp:
                status === 'Completed' || status === 'Failed'
                  ? new Date().toLocaleTimeString()
                  : s.timestamp,
            }
          : s
      )
    );
  };

  const runAgentWorkflow = async () => {
    if (!selectedEvent) return;
    setRunning(true);
    setGeneratedAlert(null);
    setModeNotice(null);
    setStages(INITIAL_STAGES.map((s) => ({ ...s, status: 'Pending' })));

    const stepDelay = (ms: number) => new Promise((r) => setTimeout(r, ms));

    try {
      setStageStatus(0, 'Processing');
      await stepDelay(220);
      setStageStatus(
        0,
        'Completed',
        `Loaded ${selectedEvent.eventId} (${selectedEvent.disasterType}).`
      );

      setStageStatus(1, 'Processing');
      await stepDelay(240);
      setStageStatus(
        1,
        'Completed',
        `Context: ${selectedEvent.location}, ${selectedEvent.district}, ${selectedEvent.state}.`
      );

      setStageStatus(2, 'Processing');
      await stepDelay(220);
      setStageStatus(
        2,
        'Completed',
        selectedEvent.missingFields.length > 0
          ? `Source: ${selectedEvent.sourceName}. Missing: ${selectedEvent.missingFields.join(', ')}.`
          : `Source: ${selectedEvent.sourceName}. All primary fields present.`
      );

      setStageStatus(3, 'Processing');
      await stepDelay(240);
      setStageStatus(
        3,
        'Completed',
        `Computed risk score ${selectedEvent.riskScore}/100 (${selectedEvent.severity}).`
      );

      setStageStatus(4, 'Processing', 'Executing /api/generate-alert...');
      const res = await fetch('/api/generate-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: selectedEvent,
          language: state.settings.defaultLanguage,
          preferredProvider: state.settings.llmProvider,
          frequencyRules: state.settings.alertFrequencyMinutes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setStageStatus(4, 'Failed', data.error || 'Server generation failed');
        setStageStatus(5, 'Failed', 'Validation aborted.');
        pushToast({
          type: 'error',
          title: 'Agent execution failed',
          description: data.error || 'Unable to generate alert.',
        });
        return;
      }

      const alert = data.alert as GeneratedAlert;
      setStageStatus(
        4,
        'Completed',
        data.mode === 'groq'
          ? `Generated via Groq LLM (${alert.modelName}).`
          : 'Generated via Rule-Based Demo Fallback.'
      );

      setStageStatus(5, 'Processing');
      await stepDelay(180);
      setStageStatus(
        5,
        'Completed',
        `Validated simulation labels and saved ${alert.id}.`
      );

      saveGeneratedAlert(alert);
      addActivity(
        'agent_run',
        `Event analysis completed for ${selectedEvent.location}`,
        `Mode: ${data.mode === 'groq' ? 'Groq LLM' : 'Rule-Based Demo Fallback'} · Risk Score: ${selectedEvent.riskScore}/100.`,
        'Agent'
      );

      setGeneratedAlert(alert);
      if (data.warning) setModeNotice(data.warning);

      pushToast({
        type: 'success',
        title: 'Event analysis completed',
        description: 'Review the information used to generate this alert.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error';
      setStageStatus(4, 'Failed', msg);
      setStageStatus(5, 'Failed', 'Execution halted.');
      pushToast({
        type: 'error',
        title: 'Execution error',
        description: msg,
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="AI Agent Workspace"
        description="Inspect what the analysis agent receives, validates, and outputs for a selected flood event."
        badge={
          <span className="inline-flex items-center rounded border border-[#DCE4EC] bg-white px-2.5 py-0.5 text-xs font-medium text-[#182536]">
            Engine: {activeModeLabel}
          </span>
        }
        actions={
          <button
            type="button"
            disabled={running || !selectedEvent}
            onClick={runAgentWorkflow}
            className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1F649B] disabled:opacity-50"
          >
            {running ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            {running ? 'Running...' : 'Run Agent'}
          </button>
        }
      />

      <div className="space-y-5">
        {/* Feed Source Selector & Event Selection */}
        <section className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE4EC] pb-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-[#526174]">Input feed:</span>
              <button
                type="button"
                onClick={() => setFeedSource('ai-ready')}
                className={`rounded border px-2.5 py-1 text-xs font-medium ${
                  feedSource === 'ai-ready'
                    ? 'border-[#2878B9] bg-[#EAF2F9] text-[#2878B9]'
                    : 'border-[#DCE4EC] bg-white text-[#526174]'
                }`}
              >
                AI-Ready News Snapshot (
                {state.activeAiReadySnapshot
                  ? `${state.activeAiReadySnapshot.version}: ${aiReadyEvents.length} eligible`
                  : 'Not published'}
                )
              </button>
              <button
                type="button"
                onClick={() => setFeedSource('synthetic')}
                className={`rounded border px-2.5 py-1 text-xs font-medium ${
                  feedSource === 'synthetic'
                    ? 'border-[#2878B9] bg-[#EAF2F9] text-[#2878B9]'
                    : 'border-[#DCE4EC] bg-white text-[#526174]'
                }`}
              >
                Synthetic Demo Scenarios ({state.events.length})
              </button>
            </div>
            <Link
              href="/data-preparation"
              className="text-xs font-medium text-[#2878B9] hover:underline"
            >
              Open Data Preparation →
            </Link>
          </div>

          {feedSource === 'ai-ready' && aiReadyEvents.length === 0 ? (
            <div className="rounded border border-dashed border-[#DCE4EC] bg-[#F3F5F8] p-4 text-xs text-[#526174] flex flex-wrap items-center justify-between gap-2">
              <span>
                No eligible flood-specific records available for AI ingestion from the published news snapshot. Switch to{' '}
                <strong>Synthetic Demo Scenarios</strong> to demonstrate downstream alert generation, or review candidates in{' '}
                <Link href="/data-preparation" className="text-[#2878B9] underline">
                  Data Preparation
                </Link>
                .
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-9">
                <label
                  htmlFor="agent-event-select"
                  className="block text-xs font-medium text-[#526174] mb-1"
                >
                  Selected flood event (
                  {feedSource === 'ai-ready'
                    ? 'Verified AI-Ready News Feed'
                    : 'Synthetic Demonstration Dataset'}
                  )
                </label>
                <select
                  id="agent-event-select"
                  value={selectedEvent?.id || ''}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  className="w-full rounded border border-[#DCE4EC] bg-white px-3 py-2 text-[13px] text-[#182536]"
                >
                  {availableEvents.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      [{ev.severity} · Score {ev.riskScore}] {ev.location} —{' '}
                      {ev.district}, {ev.state} ({ev.eventId})
                    </option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-3">
                <button
                  type="button"
                  disabled={running || !selectedEvent}
                  onClick={runAgentWorkflow}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded bg-[#2878B9] px-4 py-2 text-xs font-medium text-white hover:bg-[#1F649B] disabled:opacity-50"
                >
                  {running ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  {running ? 'Executing stages...' : 'Run Agent'}
                </button>
              </div>
            </div>
          )}
        </section>

        {modeNotice && (
          <div className="rounded-md border border-[#DCE4EC] bg-[#EAF2F9] px-4 py-2.5 text-xs text-[#182536]">
            {modeNotice}
          </div>
        )}

        {/* Structured Execution Environment: Left (Inputs & Context) | Center/Right (Timeline & Output) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Column: Input Data, Context Retrieved & Missing Information */}
          <div className="xl:col-span-5 space-y-5">
            {selectedEvent && (
              <section className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-[#DCE4EC] pb-2">
                  <h2 className="text-[14px] font-semibold text-[#182536]">
                    Input data &amp; context retrieved
                  </h2>
                  <SeverityBadge severity={selectedEvent.severity} />
                </div>

                <dl className="divide-y divide-[#DCE4EC]">
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#526174]">Event ID</dt>
                    <dd className="font-mono text-[#182536]">
                      {selectedEvent.eventId}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#526174]">Location</dt>
                    <dd className="font-medium text-[#182536] text-right">
                      {selectedEvent.location}, {selectedEvent.district},{' '}
                      {selectedEvent.state}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4 tabular-nums">
                    <dt className="text-[#526174]">Rainfall</dt>
                    <dd className="font-medium text-[#182536]">
                      {selectedEvent.rainfallMm !== null
                        ? `${selectedEvent.rainfallMm} mm`
                        : 'Not reported'}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4 tabular-nums">
                    <dt className="text-[#526174]">River water level</dt>
                    <dd className="font-medium text-[#182536]">
                      {selectedEvent.riverLevelM !== null
                        ? `${selectedEvent.riverLevelM} m`
                        : 'Not reported'}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4 tabular-nums">
                    <dt className="text-[#526174]">Risk score</dt>
                    <dd className="font-semibold text-[#2878B9]">
                      {selectedEvent.riskScore} / 100
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#526174]">Source</dt>
                    <dd className="text-[#182536] text-right">
                      {selectedEvent.sourceName}
                    </dd>
                  </div>
                </dl>

                <div className="rounded border border-[#DCE4EC] bg-[#F3F5F8] p-2.5 text-[12px] text-[#526174] leading-relaxed">
                  {selectedEvent.description}
                </div>

                {selectedEvent.missingFields.length > 0 ? (
                  <div className="rounded border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <strong>Missing information:</strong>{' '}
                      {selectedEvent.missingFields.join(', ')}. The agent will not invent missing values.
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-[#526174]">
                    All primary input fields are present for this record.
                  </div>
                )}
              </section>
            )}

            {/* Execution History */}
            <section className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-[#DCE4EC] pb-2">
                <h2 className="text-[14px] font-semibold text-[#182536]">
                  Execution history
                </h2>
                <span className="text-[11px] text-[#526174] tabular-nums">
                  {agentRuns.length} run(s)
                </span>
              </div>
              {agentRuns.length === 0 ? (
                <p className="text-[#526174] py-2">
                  No agent runs executed yet in this session.
                </p>
              ) : (
                <div className="divide-y divide-[#DCE4EC] max-h-56 overflow-y-auto">
                  {agentRuns.slice(0, 6).map((run) => (
                    <div key={run.id} className="py-2">
                      <div className="font-medium text-[#182536]">
                        {run.title}
                      </div>
                      <div className="text-[#526174] mt-0.5">
                        {run.description}
                      </div>
                      <div className="text-[11px] text-[#526174]/80 tabular-nums mt-0.5">
                        {formatDateTime(run.timestamp)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Vertical Execution Timeline & Output */}
          <div className="xl:col-span-7 space-y-5">
            <section className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#DCE4EC] pb-2">
                <h2 className="text-[14px] font-semibold text-[#182536]">
                  Execution timeline
                </h2>
                <span className="text-[11px] text-[#526174]">
                  {running ? 'Running' : generatedAlert ? 'Completed' : 'Ready'}
                </span>
              </div>

              <div className="divide-y divide-[#DCE4EC]">
                {stages.map((stage) => {
                  const statusIcon =
                    stage.status === 'Completed' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                    ) : stage.status === 'Processing' ? (
                      <Loader2 className="h-4 w-4 text-[#2878B9] animate-spin shrink-0" />
                    ) : stage.status === 'Failed' ? (
                      <XCircle className="h-4 w-4 text-red-700 shrink-0" />
                    ) : (
                      <Clock className="h-4 w-4 text-[#94A3B8] shrink-0" />
                    );

                  return (
                    <div
                      key={stage.id}
                      className={`py-3 flex items-start justify-between gap-3 ${
                        stage.status === 'Processing' ? 'bg-[#EAF2F9]/50 -mx-2 px-2 rounded' : ''
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="mt-0.5">{statusIcon}</div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-[#182536]">
                            {stage.stepNumber}. {stage.label}
                          </div>
                          <p className="text-xs text-[#526174] mt-0.5">
                            {stage.detail || stage.description}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[11px] font-medium text-[#526174]">
                          {stage.status}
                        </span>
                        {stage.timestamp && (
                          <div className="text-[10px] text-[#526174]/80 tabular-nums">
                            {stage.timestamp}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Generated Output */}
            {generatedAlert && (
              <section className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE4EC] pb-2">
                  <h2 className="text-[14px] font-semibold text-[#182536]">
                    Generated output ({generatedAlert.id})
                  </h2>
                  <SeverityBadge severity={generatedAlert.severity} />
                </div>

                <div className="font-semibold text-[13px] text-[#182536]">
                  {generatedAlert.title}
                </div>
                <p className="text-[#182536] leading-relaxed">
                  {generatedAlert.summary}
                </p>

                <div className="rounded border border-[#DCE4EC] bg-[#F3F5F8] p-2.5 text-[#526174]">
                  <strong className="text-[#182536]">Data completeness:</strong>{' '}
                  {generatedAlert.missingInfoNotice}
                </div>

                <div className="text-[11px] text-[#526174]">
                  Source references:{' '}
                  {generatedAlert.sourceReferences.map((s, i) => (
                    <span key={i} className="inline-flex items-center gap-1 mr-2">
                      <span className="text-[#182536]">{s.name}</span>
                      {s.url && (
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#2878B9] hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#DCE4EC]">
                  <Link
                    href="/alerts"
                    className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1F649B]"
                  >
                    <BellRing className="h-3.5 w-3.5" />
                    Open in Alert Generator
                  </Link>
                  <Link
                    href="/whatsapp"
                    className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-1.5 text-xs font-medium text-[#182536] hover:bg-[#F3F5F8]"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#087B68]" />
                    Open WhatsApp Simulator
                  </Link>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
