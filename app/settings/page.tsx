'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { RotateCcw, Save } from 'lucide-react';
import { useSimulation } from '@/components/shared/SimulationProvider';
import { PageHeader } from '@/components/shared/PageHeader';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { AlertLanguage } from '@/types/alert';
import { SystemSettings } from '@/types/settings';

export default function SystemSettingsPage() {
  const {
    state,
    integrationStatus,
    updateSettings,
    resetAllDemoData,
    refreshIntegrationStatus,
    pushToast,
  } = useSimulation();

  const [draftOverride, setDraftOverride] = useState<SystemSettings | null>(
    null
  );
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const draft = draftOverride ?? state.settings;
  const setDraft = (updater: (prev: SystemSettings) => SystemSettings) => {
    setDraftOverride((prev) => updater(prev ?? state.settings));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(draft);
    setDraftOverride(null);
    pushToast({
      type: 'success',
      title: 'Configuration saved',
      description: 'Re-scored flood events using updated thresholds.',
    });
  };

  const activeSourcesCount = state.sources.filter(
    (s) => s.status === 'Simulated Active'
  ).length;

  return (
    <div>
      <PageHeader
        title="System Settings"
        description="Configure the demonstration environment, AI provider, risk thresholds, and integration placeholders."
        actions={
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded border border-[#DCE4EC] bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
        }
      />

      {/* Enterprise Grouped Settings Console */}
      <form
        onSubmit={handleSave}
        className="rounded-md border border-[#DCE4EC] bg-white divide-y divide-[#DCE4EC]"
      >
        {/* Group 1: AI Configuration */}
        <section className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-1">
            <h2 className="text-[15px] font-semibold text-[#182536]">
              AI configuration
            </h2>
            <p className="text-xs text-[#526174] leading-relaxed">
              Select how alert drafts are generated. API credentials stay strictly server-side via environment variables.
            </p>
          </div>

          <div className="lg:col-span-8 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#DCE4EC] bg-[#F3F5F8] px-3 py-2">
              <span className="text-[#526174]">
                Groq status:{' '}
                <strong className="text-[#182536]">
                  {integrationStatus?.groq.configured
                    ? 'API key configured'
                    : 'Not configured (using fallback)'}
                </strong>
              </span>
              <span className="font-mono text-[11px] text-[#526174]">
                Model: {integrationStatus?.groq.model || 'llama-3.3-70b-versatile'}
              </span>
            </div>

            <div>
              <label
                htmlFor="llm-provider"
                className="block font-medium text-[#182536] mb-1"
              >
                Preferred alert provider
              </label>
              <select
                id="llm-provider"
                value={draft.llmProvider}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    llmProvider: e.target.value as 'groq' | 'fallback',
                  }))
                }
                className="w-full max-w-md rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs text-[#182536]"
              >
                <option value="groq">
                  Groq LLM (falls back automatically if GROQ_API_KEY is unset)
                </option>
                <option value="fallback">
                  Deterministic Rule-Based Demo Fallback
                </option>
              </select>
            </div>
          </div>
        </section>

        {/* Group 2: Alert Configuration */}
        <section className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-1">
            <h2 className="text-[15px] font-semibold text-[#182536]">
              Alert configuration
            </h2>
            <p className="text-xs text-[#526174] leading-relaxed">
              Configure default notice language, simulated severity score thresholds (0–100), and example update intervals.
            </p>
          </div>

          <div className="lg:col-span-8 space-y-4 text-xs">
            <div>
              <label
                htmlFor="default-lang"
                className="block font-medium text-[#182536] mb-1"
              >
                Default notice language
              </label>
              <select
                id="default-lang"
                value={draft.defaultLanguage}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    defaultLanguage: e.target.value as AlertLanguage,
                  }))
                }
                className="w-full max-w-xs rounded border border-[#DCE4EC] bg-white px-3 py-2 text-xs text-[#182536]"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="mr">Marathi (मराठी)</option>
              </select>
            </div>

            <div>
              <div className="font-medium text-[#182536] mb-1.5">
                Risk score thresholds (0–100)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-lg tabular-nums">
                <div>
                  <label className="block text-[11px] text-[#526174] mb-1">
                    Moderate min
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={45}
                    value={draft.riskThresholds.moderateMin}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        riskThresholds: {
                          ...p.riskThresholds,
                          moderateMin: Number(e.target.value) || 25,
                        },
                      }))
                    }
                    className="w-full rounded border border-[#DCE4EC] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#526174] mb-1">
                    High min
                  </label>
                  <input
                    type="number"
                    min={35}
                    max={70}
                    value={draft.riskThresholds.highMin}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        riskThresholds: {
                          ...p.riskThresholds,
                          highMin: Number(e.target.value) || 50,
                        },
                      }))
                    }
                    className="w-full rounded border border-[#DCE4EC] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#526174] mb-1">
                    Severe min
                  </label>
                  <input
                    type="number"
                    min={60}
                    max={95}
                    value={draft.riskThresholds.severeMin}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        riskThresholds: {
                          ...p.riskThresholds,
                          severeMin: Number(e.target.value) || 75,
                        },
                      }))
                    }
                    className="w-full rounded border border-[#DCE4EC] px-2.5 py-1.5"
                  />
                </div>
              </div>
            </div>

            <div>
              <div className="font-medium text-[#182536] mb-1.5">
                Update interval by severity (minutes, demo policy)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-lg tabular-nums">
                {(['Low', 'Moderate', 'High', 'Severe'] as const).map((sev) => (
                  <div key={sev}>
                    <label className="block text-[11px] text-[#526174] mb-1">
                      {sev}
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={1440}
                      value={draft.alertFrequencyMinutes[sev]}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          alertFrequencyMinutes: {
                            ...p.alertFrequencyMinutes,
                            [sev]: Math.max(5, Number(e.target.value) || 30),
                          },
                        }))
                      }
                      className="w-full rounded border border-[#DCE4EC] px-2.5 py-1.5"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Group 3: Data Source Configuration */}
        <section className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-1">
            <h2 className="text-[15px] font-semibold text-[#182536]">
              Data source configuration
            </h2>
            <p className="text-xs text-[#526174] leading-relaxed">
              Overview of configured authorities and demo feeds used during simulated monitoring runs.
            </p>
          </div>

          <div className="lg:col-span-8 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-6 tabular-nums">
              <div>
                <div className="text-[#526174]">Configured sources</div>
                <div className="text-base font-semibold text-[#182536]">
                  {state.sources.length}
                </div>
              </div>
              <div>
                <div className="text-[#526174]">Simulated active</div>
                <div className="text-base font-semibold text-[#087B68]">
                  {activeSourcesCount}
                </div>
              </div>
            </div>
            <Link
              href="/data-sources"
              className="rounded border border-[#DCE4EC] bg-white px-3 py-1.5 font-medium text-[#2878B9] hover:bg-[#EAF2F9]"
            >
              Manage sources
            </Link>
          </div>
        </section>

        {/* Group 4: Future Integrations */}
        <section className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-1">
            <h2 className="text-[15px] font-semibold text-[#182536]">
              Future integrations
            </h2>
            <p className="text-xs text-[#526174] leading-relaxed">
              Server-side environment status for planned n8n workflow and WhatsApp Business API connectors.
            </p>
          </div>

          <div className="lg:col-span-8 space-y-3 text-xs">
            <div className="divide-y divide-[#DCE4EC] border border-[#DCE4EC] rounded">
              <div className="p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-medium text-[#182536]">
                    n8n automation webhook
                  </div>
                  <div className="text-[11px] text-[#526174]">
                    Env <code>N8N_WEBHOOK_URL</code>:{' '}
                    {integrationStatus?.n8n.webhookUrlConfigured
                      ? integrationStatus.n8n.webhookUrlMasked
                      : 'Not set'}
                  </div>
                </div>
                <span className="text-[11px] font-medium text-[#526174]">
                  Not connected
                </span>
              </div>

              <div className="p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-medium text-[#182536]">
                    WhatsApp Business API
                  </div>
                  <div className="text-[11px] text-[#526174]">
                    Endpoint:{' '}
                    {integrationStatus?.whatsapp.apiEndpointConfigured
                      ? 'Configured (inactive)'
                      : 'Not set'}{' '}
                    · Phone ID:{' '}
                    {integrationStatus?.whatsapp.phoneNumberIdConfigured
                      ? 'Configured (inactive)'
                      : 'Not set'}
                  </div>
                </div>
                <span className="text-[11px] font-medium text-[#087B68]">
                  Local simulator active
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void refreshIntegrationStatus()}
              className="text-xs font-medium text-[#2878B9] hover:underline"
            >
              Re-check server environment status
            </button>
          </div>
        </section>

        {/* Group 5: Simulation Settings & Save Footer */}
        <section className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-1">
            <h2 className="text-[15px] font-semibold text-[#182536]">
              Simulation settings
            </h2>
            <p className="text-xs text-[#526174] leading-relaxed">
              Control demonstration guardrails and simulated WhatsApp failure testing.
            </p>
          </div>

          <div className="lg:col-span-8 space-y-4 text-xs">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.demoMode}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, demoMode: e.target.checked }))
                }
                className="rounded border-[#DCE4EC] text-[#2878B9]"
              />
              <span className="font-medium text-[#182536]">
                Demonstration simulation mode enabled
              </span>
            </label>

            <div className="max-w-sm">
              <label className="block font-medium text-[#182536] mb-1 tabular-nums">
                Simulated delivery failure rate ({draft.simulateDeliveryFailureRate}%)
              </label>
              <input
                type="range"
                min={0}
                max={50}
                step={5}
                value={draft.simulateDeliveryFailureRate}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    simulateDeliveryFailureRate: Number(e.target.value),
                  }))
                }
                className="w-full"
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded bg-[#2878B9] px-4 py-2 text-xs font-medium text-white hover:bg-[#1F649B]"
              >
                <Save className="h-3.5 w-3.5" />
                Save configuration
              </button>
            </div>
          </div>
        </section>
      </form>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset all demonstration data?"
        description="This removes uploaded CSV datasets, alert history, and simulation logs, restoring the initial 18 demonstration records."
        confirmLabel="Reset Demo Data"
        onConfirm={() => {
          setResetConfirmOpen(false);
          setDraftOverride(null);
          resetAllDemoData();
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
