'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Loader2,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import { useSimulation } from '@/components/shared/SimulationProvider';
import { AlertLanguage, GeneratedAlert } from '@/types/alert';
import {
  SimulatedDeliveryStatus,
  WhatsAppDeliveryRecord,
} from '@/types/subscriber';
import { generateFallbackAlert } from '@/lib/ai/fallback';
import { AlertSelectorCard } from '@/components/whatsapp/AlertSelectorCard';
import { RecipientSelectorCard } from '@/components/whatsapp/RecipientSelectorCard';
import { WhatsAppPhonePreview } from '@/components/whatsapp/WhatsAppPhonePreview';
import { DeliverySummaryCard } from '@/components/whatsapp/DeliverySummaryCard';
import { PageHeader } from '@/components/shared/PageHeader';

export default function WhatsAppSimulatorPage() {
  const {
    state,
    integrationStatus,
    setActiveAlertId,
    saveGeneratedAlert,
    updateAlertContent,
    recordWhatsAppDeliveries,
    toggleSubscriber,
    pushToast,
  } = useSimulation();

  const [selectedRecipientIds, setSelectedRecipientIds] = useState<string[]>(
    () =>
      state.subscribers
        .filter((s) => s.subscribed)
        .slice(0, 3)
        .map((s) => s.id)
  );
  const [previewRecipientId, setPreviewRecipientId] = useState<string | null>(
    () => state.subscribers.find((s) => s.subscribed)?.id ?? null
  );
  const [manualLanguage, setManualLanguage] = useState<AlertLanguage | null>(
    null
  );

  const [sendingStage, setSendingStage] =
    useState<SimulatedDeliveryStatus | null>(null);
  const [sendingMessage, setSendingMessage] = useState<string | null>(null);
  const [simulateFailureOnce, setSimulateFailureOnce] = useState(false);
  const [lastRunDeliveries, setLastRunDeliveries] = useState<
    WhatsAppDeliveryRecord[]
  >([]);

  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [editingOpen, setEditingOpen] = useState(false);
  const [editDraft, setEditDraft] = useState('');

  const selectedAlert =
    state.alerts.find((a) => a.id === state.activeAlertId) ||
    state.alerts[0] ||
    null;

  const eligibleSelectedRecipients = useMemo(
    () =>
      state.subscribers.filter(
        (s) => s.subscribed && selectedRecipientIds.includes(s.id)
      ),
    [state.subscribers, selectedRecipientIds]
  );

  const subscribedPool = useMemo(
    () => state.subscribers.filter((s) => s.subscribed),
    [state.subscribers]
  );

  const previewRecipient = useMemo(() => {
    if (previewRecipientId) {
      const found = eligibleSelectedRecipients.find(
        (s) => s.id === previewRecipientId
      );
      if (found) return found;
    }
    return eligibleSelectedRecipients[0] || subscribedPool[0] || null;
  }, [previewRecipientId, eligibleSelectedRecipients, subscribedPool]);

  const previewLanguage: AlertLanguage =
    manualLanguage ??
    previewRecipient?.preferredLanguage ??
    selectedAlert?.language ??
    state.settings.defaultLanguage;

  const activeMessageText = useMemo(() => {
    if (!selectedAlert) return '';
    if (selectedAlert.editedBody && previewLanguage === selectedAlert.language) {
      return selectedAlert.editedBody;
    }
    return (
      selectedAlert.translations[previewLanguage]?.text ||
      selectedAlert.editedBody ||
      selectedAlert.translations.en?.text ||
      selectedAlert.summary
    );
  }, [selectedAlert, previewLanguage]);

  const latestDeliveriesForAlert = useMemo(() => {
    if (!selectedAlert) return [];
    return state.deliveries.filter((d) => d.alertId === selectedAlert.id);
  }, [state.deliveries, selectedAlert]);

  const handleToggleRecipient = (id: string) => {
    setSelectedRecipientIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      if (!prev.includes(id)) {
        setPreviewRecipientId(id);
        setManualLanguage(null);
      }
      return next;
    });
  };

  const handleSelectAllEligible = (ids: string[]) => {
    setSelectedRecipientIds((prev) => Array.from(new Set([...prev, ...ids])));
    if (ids.length > 0 && !previewRecipientId) {
      setPreviewRecipientId(ids[0]);
      setManualLanguage(null);
    }
  };

  const handleClearSelection = () => {
    setSelectedRecipientIds([]);
  };

  const handleCreateQuickDemoAlert = () => {
    const baseEvent = state.events[0];
    if (!baseEvent) return;
    const demoAlert = generateFallbackAlert(
      baseEvent,
      state.settings.defaultLanguage,
      state.settings.alertFrequencyMinutes
    );
    saveGeneratedAlert(demoAlert);
    pushToast({
      type: 'info',
      title: 'Quick demo alert created',
      description: `Prepared ${demoAlert.affectedLocation} (${demoAlert.severity}) for simulation.`,
    });
  };

  const handleCopyMessage = async () => {
    if (!activeMessageText) return;
    await navigator.clipboard.writeText(activeMessageText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    pushToast({
      type: 'info',
      title: 'Copied simulated alert message',
    });
  };

  const handleOpenEdit = () => {
    if (!selectedAlert) return;
    setEditDraft(activeMessageText);
    setEditingOpen(true);
  };

  const handleSaveEdit = () => {
    if (!selectedAlert) return;
    updateAlertContent(selectedAlert.id, editDraft, previewLanguage);
    setEditingOpen(false);
    pushToast({
      type: 'success',
      title: 'Message updated',
      description: 'Saved edited message for local simulation preview.',
    });
  };

  const handleRegenerateAlert = async () => {
    if (!selectedAlert) return;
    const matchingEvent =
      state.events.find((e) => e.eventId === selectedAlert.eventId) ||
      state.events[0];
    if (!matchingEvent) return;

    setRegenerating(true);
    try {
      const res = await fetch('/api/generate-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: matchingEvent,
          language: previewLanguage,
          preferredProvider: state.settings.llmProvider,
          frequencyRules: state.settings.alertFrequencyMinutes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast({
          type: 'error',
          title: 'Regeneration failed',
          description: data.error || 'Unable to regenerate alert.',
        });
        return;
      }
      const nextAlert = data.alert as GeneratedAlert;
      saveGeneratedAlert(nextAlert);
      pushToast({
        type: 'success',
        title: `Alert regenerated (${
          data.mode === 'groq' ? 'Groq LLM' : 'Fallback'
        })`,
        description: nextAlert.affectedLocation,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Regeneration error',
        description: err instanceof Error ? err.message : 'Network error',
      });
    } finally {
      setRegenerating(false);
    }
  };

  const handleSimulateDelivery = async () => {
    if (!selectedAlert) {
      pushToast({
        type: 'warning',
        title: 'Select an alert first',
        description: 'Choose or create a simulated alert in Step 1.',
      });
      return;
    }

    if (eligibleSelectedRecipients.length === 0) {
      pushToast({
        type: 'warning',
        title: 'Select at least one active area recipient',
        description: 'Choose one or more active area users in Step 2.',
      });
      return;
    }

    // 1. Queued
    setSendingStage('Queued');
    setSendingMessage(
      `Queued free alert ${selectedAlert.id} for ${eligibleSelectedRecipients.length} area recipient(s)...`
    );
    await new Promise((r) => setTimeout(r, 380));

    // 2. Sent (Simulated)
    setSendingStage('Sent (Simulated)');
    setSendingMessage(
      `Simulating localized dispatch to ${eligibleSelectedRecipients.length} area user(s)...`
    );
    await new Promise((r) => setTimeout(r, 520));

    // 3. Final simulated statuses
    const newDeliveries: WhatsAppDeliveryRecord[] =
      eligibleSelectedRecipients.map((sub, idx) => {
        const lang = sub.preferredLanguage;
        const bodyText =
          selectedAlert.editedBody && lang === selectedAlert.language
            ? selectedAlert.editedBody
            : selectedAlert.translations[lang]?.text ||
              selectedAlert.editedBody ||
              selectedAlert.translations.en?.text ||
              selectedAlert.summary;

        const shouldFail =
          (simulateFailureOnce && idx === eligibleSelectedRecipients.length - 1) ||
          Math.random() * 100 < state.settings.simulateDeliveryFailureRate;

        const finalStatus: SimulatedDeliveryStatus = shouldFail
          ? 'Failed (Simulated)'
          : 'Delivered (Simulated)';

        return {
          id: `wa-sim-${Date.now()}-${idx}`,
          alertId: selectedAlert.id,
          eventId: selectedAlert.eventId,
          recipientId: sub.id,
          recipientName: sub.name,
          recipientHandle: sub.fictionalHandle,
          recipientDistrict: sub.district,
          recipientLocation: `${sub.location}, ${sub.district}`,
          language: lang,
          messageText: bodyText,
          status: finalStatus,
          timestamp: new Date().toISOString(),
          simulatedLatencyMs: 180 + idx * 65,
          note:
            finalStatus === 'Failed (Simulated)'
              ? 'Simulated delivery failure for testing (local simulator only).'
              : 'Simulated delivery in local WhatsApp demo UI (no real WhatsApp API called).',
        };
      });

    recordWhatsAppDeliveries(newDeliveries, selectedAlert.id);
    setLastRunDeliveries(newDeliveries);
    setSendingStage(null);
    setSendingMessage(null);
    setSimulateFailureOnce(false);

    const deliveredCount = newDeliveries.filter(
      (d) => d.status === 'Delivered (Simulated)'
    ).length;

    pushToast({
      type: deliveredCount === newDeliveries.length ? 'success' : 'warning',
      title: 'Simulated Alert Delivery Complete',
      description: `${deliveredCount}/${newDeliveries.length} simulated deliveries completed (local simulator only).`,
    });
  };

  return (
    <div>
      <PageHeader
        title="WhatsApp Simulator"
        description="Preview the alert before simulating free delivery to area users."
        actions={
          <div className="rounded border border-[#DCE4EC] bg-[#EAF3F1] px-3 py-1.5 text-xs text-[#087B68] font-medium">
            Local Simulator Active · No real WhatsApp messages are sent
          </div>
        }
      />

      {/* Responsive Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (~58%): Step 1, Step 2, Actions & Result Summary */}
        <div className="lg:col-span-7 space-y-5">
          {/* STEP 1 – SELECT ALERT */}
          <AlertSelectorCard
            alerts={state.alerts}
            selectedAlert={selectedAlert}
            onSelectAlert={(id) => {
              setActiveAlertId(id);
              setLastRunDeliveries([]);
            }}
            onCreateSampleAlert={handleCreateQuickDemoAlert}
          />

          {/* STEP 2 – SELECT RECIPIENTS */}
          <RecipientSelectorCard
            subscribers={state.subscribers}
            selectedRecipientIds={selectedRecipientIds}
            onToggleRecipient={handleToggleRecipient}
            onSelectAllEligible={handleSelectAllEligible}
            onClearSelection={handleClearSelection}
            onToggleSubscriptionStatus={toggleSubscriber}
          />

          {/* ACTION BAR */}
          <section
            aria-label="Simulation actions"
            className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="button"
                disabled={
                  sendingStage !== null ||
                  !selectedAlert ||
                  eligibleSelectedRecipients.length === 0
                }
                onClick={handleSimulateDelivery}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded bg-[#2878B9] px-4 py-2 text-xs font-medium text-white hover:bg-[#1F649B] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                {sendingStage ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>
                  {sendingStage
                    ? `Simulating (${sendingStage})...`
                    : `Simulate Alert Delivery (${eligibleSelectedRecipients.length})`}
                </span>
              </button>

              {/* Secondary Outlined Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!selectedAlert}
                  onClick={handleCopyMessage}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E5EAF0] bg-white px-3 py-2 text-xs font-medium text-[#172033] hover:bg-[#F5F7FA] disabled:opacity-45 transition-colors focus:outline-none focus:ring-2 focus:ring-[#1687D9]"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#697586]" />
                  )}
                  {copied ? 'Copied' : 'Copy Message'}
                </button>

                <button
                  type="button"
                  disabled={!selectedAlert}
                  onClick={handleOpenEdit}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E5EAF0] bg-white px-3 py-2 text-xs font-medium text-[#172033] hover:bg-[#F5F7FA] disabled:opacity-45 transition-colors focus:outline-none focus:ring-2 focus:ring-[#1687D9]"
                >
                  <Edit3 className="h-3.5 w-3.5 text-[#697586]" />
                  Edit Message
                </button>

                <button
                  type="button"
                  disabled={!selectedAlert || regenerating}
                  onClick={handleRegenerateAlert}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E5EAF0] bg-white px-3 py-2 text-xs font-medium text-[#172033] hover:bg-[#F5F7FA] disabled:opacity-45 transition-colors focus:outline-none focus:ring-2 focus:ring-[#1687D9]"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 text-[#697586] ${
                      regenerating ? 'animate-spin' : ''
                    }`}
                  />
                  Regenerate Alert
                </button>
              </div>
            </div>

            {/* Progress / Confirmation Status during simulation */}
            {sendingMessage && (
              <div className="rounded-md border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-[#172033] flex items-center gap-2.5">
                <Loader2 className="h-4 w-4 animate-spin text-[#1687D9] shrink-0" />
                <div>
                  <span className="font-semibold">{sendingStage}: </span>
                  <span className="text-[#697586]">{sendingMessage}</span>
                </div>
              </div>
            )}

            {/* Subtle optional failure test toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5EAF0] text-xs text-[#697586]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={simulateFailureOnce}
                  onChange={(e) => setSimulateFailureOnce(e.target.checked)}
                  className="rounded border-[#CBD5E1] text-[#1687D9] focus:ring-[#1687D9]"
                />
                <span>Include 1 simulated failure (test Failed status)</span>
              </label>

              <span>
                API Status:{' '}
                <strong className="font-medium text-[#172033]">
                  {integrationStatus?.whatsapp.connected
                    ? 'Connected'
                    : 'Not Connected (Local Simulator)'}
                </strong>
              </span>
            </div>
          </section>

          {/* VISUAL DELIVERY SUMMARY (shown only after delivery runs) */}
          {lastRunDeliveries.length > 0 && (
            <DeliverySummaryCard records={lastRunDeliveries} />
          )}
        </div>

        {/* Right Column (~42%): Sticky Step 3 Phone Preview */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <WhatsAppPhonePreview
            selectedAlert={selectedAlert}
            previewLanguage={previewLanguage}
            onChangeLanguage={(lang) => setManualLanguage(lang)}
            previewRecipient={previewRecipient}
            eligibleRecipients={
              eligibleSelectedRecipients.length > 0
                ? eligibleSelectedRecipients
                : subscribedPool
            }
            onChangePreviewRecipient={(id) => {
              setPreviewRecipientId(id);
              setManualLanguage(null);
            }}
            latestDeliveriesForAlert={latestDeliveriesForAlert}
            activeDeliveryStage={sendingStage}
          />
        </div>
      </div>

      {/* Edit Message Modal */}
      {editingOpen && selectedAlert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-message-title"
          className="fixed inset-0 z-50 bg-[#101B2D]/60 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-lg border border-[#E5EAF0] max-w-xl w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5EAF0] pb-3">
              <div>
                <h3
                  id="edit-message-title"
                  className="text-sm font-semibold text-[#172033]"
                >
                  Edit Simulated Message ({previewLanguage.toUpperCase()})
                </h3>
                <p className="text-xs text-[#697586]">
                  Alert ID: {selectedAlert.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOpen(false)}
                className="p-1.5 rounded-md text-[#697586] hover:bg-[#F5F7FA]"
                aria-label="Close editor"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <textarea
              value={editDraft}
              onChange={(e) => setEditDraft(e.target.value)}
              rows={13}
              className="w-full rounded-md border border-[#E5EAF0] bg-[#F5F7FA] p-3 text-xs font-mono text-[#172033] focus:border-[#1687D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1687D9]/20"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingOpen(false)}
                className="rounded-md border border-[#E5EAF0] bg-white px-3.5 py-2 text-xs font-medium text-[#697586] hover:bg-[#F5F7FA]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="rounded-md bg-[#1687D9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1273BA]"
              >
                Save Message Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
