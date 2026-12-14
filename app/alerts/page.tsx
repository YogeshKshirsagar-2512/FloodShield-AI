'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BellRing,
  RefreshCw,
  Copy,
  Check,
  Edit3,
  MessageSquare,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { useSimulation } from '@/components/shared/SimulationProvider';
import { AlertLanguage, GeneratedAlert } from '@/types/alert';
import { SeverityBadge, SimulationTag } from '@/components/shared/Badges';
import { PageHeader } from '@/components/shared/PageHeader';
import { formatDateTime, formatTime } from '@/lib/utils/date';

const LANGUAGE_LABELS: Record<AlertLanguage, string> = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  mr: 'Marathi (मराठी)',
};

export default function AlertGeneratorPage() {
  const router = useRouter();
  const {
    state,
    integrationStatus,
    setSelectedEventId,
    setActiveAlertId,
    saveGeneratedAlert,
    updateAlertContent,
    pushToast,
  } = useSimulation();

  const selectedEvent =
    state.events.find((e) => e.id === state.selectedEventId) ||
    state.events[0] ||
    null;

  const activeAlert: GeneratedAlert | null =
    state.alerts.find((a) => a.id === state.activeAlertId) ||
    state.alerts.find((a) => a.eventId === selectedEvent?.eventId) ||
    null;

  const [generating, setGenerating] = useState(false);
  const [previewLang, setPreviewLang] = useState<AlertLanguage>(
    state.settings.defaultLanguage
  );
  const [editing, setEditing] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [copied, setCopied] = useState(false);

  const displayedText = activeAlert
    ? previewLang === activeAlert.language && activeAlert.editedBody
      ? activeAlert.editedBody
      : activeAlert.translations[previewLang]?.text ||
        activeAlert.editedBody ||
        activeAlert.translations.en?.text ||
        ''
    : '';

  const handleGenerate = async () => {
    if (!selectedEvent) return;
    setGenerating(true);
    setEditing(false);
    try {
      const res = await fetch('/api/generate-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: selectedEvent,
          language: previewLang,
          preferredProvider: state.settings.llmProvider,
          frequencyRules: state.settings.alertFrequencyMinutes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast({
          type: 'error',
          title: 'Alert generation failed',
          description: data.error || 'Server error',
        });
        return;
      }

      const newAlert = data.alert as GeneratedAlert;
      saveGeneratedAlert(newAlert);
      pushToast({
        type: 'success',
        title: `Alert generated (${
          data.mode === 'groq' ? 'Groq LLM' : 'Fallback'
        })`,
        description:
          data.warning || `Drafted notice for ${selectedEvent.location}.`,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Unable to reach alert service',
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveEdit = () => {
    if (!activeAlert) return;
    updateAlertContent(activeAlert.id, draftText, previewLang);
    setEditing(false);
    pushToast({
      type: 'success',
      title: 'Notice updated',
      description: 'Saved edited message text to Alert History.',
    });
  };

  const handleCopy = async () => {
    const textToCopy = editing ? draftText : displayedText;
    if (!textToCopy) return;
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    pushToast({
      type: 'info',
      title: 'Copied alert notice',
    });
  };

  const handleOpenWhatsApp = () => {
    if (!activeAlert) return;
    updateAlertContent(
      activeAlert.id,
      editing ? draftText : displayedText,
      previewLang
    );
    setActiveAlertId(activeAlert.id);
    router.push('/whatsapp');
  };

  const activeTranslationMeta = activeAlert?.translations[previewLang];

  return (
    <div>
      <PageHeader
        title="Alert Generator"
        description="Draft structured flood precautionary notices using the supplied event evidence."
        badge={
          <SimulationTag
            label={
              integrationStatus?.groq.configured &&
              state.settings.llmProvider === 'groq'
                ? 'Groq LLM'
                : 'Rule-Based Fallback'
            }
          />
        }
      />

      {/* Document Creation Two-Panel Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Event Selection, Language, Available Evidence, Controls */}
        <section
          aria-label="Event evidence and controls"
          className="xl:col-span-4 rounded-md border border-[#DCE4EC] bg-white p-4 space-y-4"
        >
          <div>
            <label
              htmlFor="alert-event-select"
              className="block text-xs font-medium text-[#526174] mb-1"
            >
              Flood event
            </label>
            <select
              id="alert-event-select"
              value={selectedEvent?.id || ''}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                setEditing(false);
              }}
              className="w-full rounded border border-[#DCE4EC] bg-white px-2.5 py-2 text-[13px] text-[#182536]"
            >
              {state.events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  [{ev.severity} · {ev.riskScore}/100] {ev.location} ({ev.district})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="text-xs font-medium text-[#526174] mb-1">
              Notice language
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['en', 'hi', 'mr'] as AlertLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    setPreviewLang(lang);
                    setEditing(false);
                  }}
                  className={`rounded border px-2 py-1.5 text-xs transition-colors ${
                    previewLang === lang
                      ? 'border-[#2878B9] bg-[#EAF2F9] text-[#2878B9] font-medium'
                      : 'border-[#DCE4EC] bg-white text-[#526174] hover:text-[#182536]'
                  }`}
                >
                  {LANGUAGE_LABELS[lang]}
                </button>
              ))}
            </div>
          </div>

          {/* Available Evidence (Original Input Data) */}
          {selectedEvent && (
            <div className="border-t border-[#DCE4EC] pt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#182536]">
                  Available evidence
                </span>
                <SeverityBadge severity={selectedEvent.severity} />
              </div>

              <dl className="divide-y divide-[#DCE4EC] tabular-nums">
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-[#526174]">Location</dt>
                  <dd className="text-[#182536] font-medium text-right">
                    {selectedEvent.location}
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-[#526174]">District / State</dt>
                  <dd className="text-[#182536] text-right">
                    {selectedEvent.district}, {selectedEvent.state}
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-[#526174]">Rainfall</dt>
                  <dd className="text-[#182536]">
                    {selectedEvent.rainfallMm !== null
                      ? `${selectedEvent.rainfallMm} mm`
                      : 'Not reported'}
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-[#526174]">River level</dt>
                  <dd className="text-[#182536]">
                    {selectedEvent.riverLevelM !== null
                      ? `${selectedEvent.riverLevelM} m`
                      : 'Not reported'}
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-[#526174]">Source</dt>
                  <dd className="text-[#182536] text-right truncate max-w-[170px]">
                    {selectedEvent.sourceName}
                  </dd>
                </div>
              </dl>

              <p className="text-[12px] text-[#526174] leading-snug bg-[#F3F5F8] border border-[#DCE4EC] rounded p-2.5">
                {selectedEvent.description}
              </p>
            </div>
          )}

          <button
            type="button"
            disabled={generating || !selectedEvent}
            onClick={handleGenerate}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded bg-[#2878B9] px-4 py-2 text-xs font-medium text-white hover:bg-[#1F649B] disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <BellRing className="h-3.5 w-3.5" />
            )}
            {generating
              ? 'Generating notice...'
              : activeAlert
              ? 'Regenerate notice'
              : 'Generate Alert'}
          </button>
        </section>

        {/* Right: Official-Style Simulated Operational Document */}
        <section
          aria-label="Generated alert document"
          className="xl:col-span-8 rounded-md border border-[#DCE4EC] bg-white overflow-hidden"
        >
          {!activeAlert ? (
            <div className="p-12 text-center space-y-2">
              <div className="text-sm font-medium text-[#182536]">
                No notice generated for this event yet
              </div>
              <p className="text-xs text-[#526174] max-w-md mx-auto">
                Review the available event evidence on the left and click <strong>Generate Alert</strong> to draft a simulated precautionary notice.
              </p>
            </div>
          ) : (
            <div>
              {/* Document Masthead */}
              <div className="border-b border-[#DCE4EC] bg-[#F3F5F8] px-6 py-4 flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-amber-800 font-semibold">
                    SIMULATED NOTICE – NOT AN OFFICIAL EMERGENCY WARNING
                  </div>
                  <h2 className="text-[17px] font-semibold text-[#182536]">
                    {activeAlert.title}
                  </h2>
                  <div className="text-xs text-[#526174] tabular-nums">
                    Notice ID: <span className="font-mono">{activeAlert.id}</span> · Updated:{' '}
                    {formatDateTime(activeAlert.lastUpdated)}
                  </div>
                </div>
                <SeverityBadge severity={activeAlert.severity} size="md" />
              </div>

              {/* Document Body */}
              <div className="p-6 space-y-5 text-[13px]">
                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-[#DCE4EC] pb-4 text-xs tabular-nums">
                  <div>
                    <dt className="text-[#526174]">Affected area</dt>
                    <dd className="font-medium text-[#182536] mt-0.5">
                      {activeAlert.affectedLocation} ({activeAlert.district},{' '}
                      {activeAlert.state})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#526174]">Update configuration</dt>
                    <dd className="font-medium text-[#182536] mt-0.5">
                      {activeAlert.nextUpdateIntervalLabel} · Next:{' '}
                      {formatTime(activeAlert.nextScheduledUpdateAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#526174]">Generation method</dt>
                    <dd className="font-medium text-[#182536] mt-0.5">
                      {activeAlert.generatedBy === 'groq'
                        ? `Groq LLM (${activeAlert.modelName})`
                        : 'Rule-Based Demo Fallback'}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#526174]">
                    Situation summary
                  </h3>
                  <p className="text-[#182536] leading-relaxed">
                    {activeAlert.summary}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#526174]">
                      Precautionary guidance
                    </h3>
                    <ul className="list-disc pl-4 space-y-1.5 text-[#182536] leading-snug">
                      {activeAlert.precautionaryInstructions.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#526174]">
                      Activities to avoid
                    </h3>
                    <ul className="list-disc pl-4 space-y-1.5 text-[#182536] leading-snug">
                      {activeAlert.activitiesToAvoid.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  <strong>Data completeness:</strong> {activeAlert.missingInfoNotice}
                </div>

                {/* Formatted Notice Text / Editor */}
                <div className="space-y-2 pt-2 border-t border-[#DCE4EC]">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#182536]">
                      Distribution text ({LANGUAGE_LABELS[previewLang]})
                    </span>
                    {activeTranslationMeta && (
                      <span className="text-[11px] text-[#526174]">
                        {activeTranslationMeta.note}
                      </span>
                    )}
                  </div>

                  {editing ? (
                    <textarea
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      rows={12}
                      className="w-full rounded border border-[#DCE4EC] bg-[#F3F5F8] p-3 text-xs font-mono text-[#182536] focus:border-[#2878B9] focus:bg-white focus:outline-none"
                    />
                  ) : (
                    <pre className="rounded border border-[#DCE4EC] bg-[#F3F5F8] p-3.5 text-xs font-sans text-[#182536] whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
                      {displayedText}
                    </pre>
                  )}
                </div>

                <div className="text-[11px] text-[#526174]">
                  Source information:{' '}
                  {activeAlert.sourceReferences.map((s, i) => (
                    <span key={i} className="inline-flex items-center gap-1 mr-2">
                      <span className="text-[#182536]">{s.name}</span>
                      {s.url && (
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#2878B9] hover:underline inline-flex items-center"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              {/* Document Footer Actions */}
              <div className="border-t border-[#DCE4EC] bg-[#F3F5F8] px-6 py-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={generating}
                    onClick={handleGenerate}
                    className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-1.5 text-xs font-medium text-[#182536] hover:bg-[#EAF2F9]"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#526174]" />
                    Regenerate
                  </button>

                  {editing ? (
                    <button
                      type="button"
                      onClick={handleSaveEdit}
                      className="inline-flex items-center gap-1.5 rounded bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Save edits
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftText(displayedText);
                        setEditing(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-1.5 text-xs font-medium text-[#182536] hover:bg-[#EAF2F9]"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-[#526174]" />
                      Edit
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-1.5 text-xs font-medium text-[#182536] hover:bg-[#EAF2F9]"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-[#526174]" />
                    )}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleOpenWhatsApp}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded bg-[#2878B9] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#1F649B]"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Open WhatsApp Simulator
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
