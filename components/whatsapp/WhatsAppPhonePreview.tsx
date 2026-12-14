'use client';

import React from 'react';
import {
  AlertCircle,
  CheckCheck,
  Clock,
  Globe,
  Info,
  Shield,
  UserCheck,
} from 'lucide-react';
import { AlertLanguage, GeneratedAlert } from '@/types/alert';
import {
  SimulatedDeliveryStatus,
  SimulatedSubscriber,
  WhatsAppDeliveryRecord,
} from '@/types/subscriber';
import { formatTime } from '@/lib/utils/date';

interface WhatsAppPhonePreviewProps {
  selectedAlert: GeneratedAlert | null;
  previewLanguage: AlertLanguage;
  onChangeLanguage: (lang: AlertLanguage) => void;
  previewRecipient: SimulatedSubscriber | null;
  eligibleRecipients: SimulatedSubscriber[];
  onChangePreviewRecipient: (id: string) => void;
  latestDeliveriesForAlert: WhatsAppDeliveryRecord[];
  activeDeliveryStage: SimulatedDeliveryStatus | null;
}

const LANGUAGE_LABELS: Record<AlertLanguage, string> = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
};

function StructuredAlertBubble({
  alert,
  language,
}: {
  alert: GeneratedAlert;
  language: AlertLanguage;
}) {
  const hasCustomEdit =
    Boolean(alert.editedBody?.trim()) && language === alert.language;
  const translatedText = alert.translations[language]?.text;

  if (language === 'en' && !hasCustomEdit) {
    const sourcesText =
      alert.sourceReferences
        .map((s) => (s.url ? `${s.name} (${s.url})` : s.name))
        .join('; ') || 'Demonstration dataset';

    return (
      <div className="space-y-2.5 text-[12.5px] leading-relaxed text-[#182536]">
        <div className="font-semibold text-[#075E54] border-b border-slate-200 pb-1.5">
          SIMULATION ALERT – FLOOD RISK
        </div>

        <div>
          <span className="font-semibold">Location: </span>
          <span>
            {alert.affectedLocation}, {alert.district}, {alert.state}
          </span>
        </div>

        <div>
          <span className="font-semibold">Severity: </span>
          <span className="font-semibold">
            {alert.severity.toUpperCase()} (SIMULATED · Risk {alert.riskScore}/100)
          </span>
        </div>

        <div className="space-y-0.5">
          <div className="font-semibold">Situation:</div>
          <p className="text-[#334155]">{alert.summary}</p>
        </div>

        <div className="space-y-0.5">
          <div className="font-semibold">Available flood indicators:</div>
          <ul className="list-disc pl-4 space-y-0.5 text-[#334155]">
            <li>Rainfall: {alert.rainfallInfo}</li>
            <li>River level: {alert.riverLevelInfo}</li>
          </ul>
        </div>

        <div className="space-y-1">
          <div className="font-semibold">Precautions:</div>
          <ol className="list-decimal pl-4 space-y-1 text-[#334155]">
            {alert.precautionaryInstructions.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>

        <div>
          <span className="font-semibold">Update frequency: </span>
          <span className="text-[#334155]">{alert.nextUpdateIntervalLabel}</span>
        </div>

        <div>
          <span className="font-semibold">Source references: </span>
          <span className="text-[#334155] break-words">{sourcesText}</span>
        </div>

        <div className="rounded bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] text-amber-950 font-medium">
          Simulated alert only. Not a real emergency warning.
        </div>
      </div>
    );
  }

  const displayBody =
    (hasCustomEdit ? alert.editedBody : translatedText) ||
    alert.translations.en?.text ||
    alert.summary;

  return (
    <div className="space-y-2 text-[12.5px] leading-relaxed text-[#182536] whitespace-pre-wrap break-words">
      {displayBody}
    </div>
  );
}

export function WhatsAppPhonePreview({
  selectedAlert,
  previewLanguage,
  onChangeLanguage,
  previewRecipient,
  eligibleRecipients,
  onChangePreviewRecipient,
  latestDeliveriesForAlert,
  activeDeliveryStage,
}: WhatsAppPhonePreviewProps) {
  const translationMeta = selectedAlert?.translations[previewLanguage];
  const latestMatchingDelivery = previewRecipient
    ? latestDeliveriesForAlert.find(
        (d) => d.recipientId === previewRecipient.id
      ) || latestDeliveriesForAlert[0]
    : latestDeliveriesForAlert[0];

  const statusToDisplay: SimulatedDeliveryStatus | 'Preview Only' =
    activeDeliveryStage ?? latestMatchingDelivery?.status ?? 'Preview Only';

  return (
    <section
      aria-labelledby="step-3-heading"
      className="rounded-md border border-[#DCE4EC] bg-white p-4 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="step-3-heading"
            className="text-[15px] font-semibold text-[#182536]"
          >
            3. WhatsApp message preview
          </h2>
          <p className="text-xs text-[#526174]">
            Review message formatting before simulating delivery.
          </p>
        </div>

        <div
          role="group"
          aria-label="Preview language"
          className="inline-flex items-center rounded border border-[#DCE4EC] bg-[#F3F5F8] p-0.5"
        >
          <Globe className="h-3.5 w-3.5 text-[#526174] ml-2 mr-1" />
          {(['en', 'hi', 'mr'] as AlertLanguage[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => onChangeLanguage(lang)}
              className={`rounded px-2 py-1 text-xs transition-colors ${
                previewLanguage === lang
                  ? 'bg-white text-[#2878B9] font-medium shadow-2xs'
                  : 'text-[#526174] hover:text-[#182536]'
              }`}
            >
              {LANGUAGE_LABELS[lang]}
            </button>
          ))}
        </div>
      </div>

      {/* Preview Recipient Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#DCE4EC] bg-[#F3F5F8] px-3 py-2 text-xs">
        <div className="flex items-center gap-1.5 text-[#526174]">
          <UserCheck className="h-3.5 w-3.5 text-[#087B68] shrink-0" />
          <span>Preview recipient:</span>
          <strong className="font-medium text-[#182536]">
            {previewRecipient ? previewRecipient.name : 'Default Demo Preview'}
          </strong>
        </div>

        {eligibleRecipients.length > 0 && (
          <select
            aria-label="Switch preview recipient"
            value={previewRecipient?.id || ''}
            onChange={(e) => onChangePreviewRecipient(e.target.value)}
            className="rounded border border-[#DCE4EC] bg-white px-2 py-1 text-xs text-[#182536]"
          >
            {eligibleRecipients.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.name} ({sub.preferredLanguage.toUpperCase()})
              </option>
            ))}
          </select>
        )}
      </div>

      {selectedAlert && translationMeta?.isFallbackTranslation && (
        <div className="flex items-start gap-2 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <Info className="h-3.5 w-3.5 text-amber-700 shrink-0 mt-0.5" />
          <span>{translationMeta.note}</span>
        </div>
      )}

      {/* Clean Smartphone Frame */}
      <div className="mx-auto w-full max-w-[390px] rounded-xl border-4 border-[#14243A] bg-[#EFEAE2] overflow-hidden">
        <div className="bg-[#075E54] text-white px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-full bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Shield className="h-4 w-4 text-emerald-100" />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold leading-tight truncate">
                FloodShield AI Dispatch
              </div>
              <div className="text-[11px] text-emerald-100/90 truncate">
                Simulated Disaster Account
              </div>
            </div>
          </div>
          <span className="rounded bg-black/25 px-2 py-0.5 text-[10px] font-medium shrink-0">
            SIMULATOR
          </span>
        </div>

        <div className="p-3.5 space-y-3 max-h-[430px] min-h-[300px] overflow-y-auto">
          <div className="rounded bg-[#FFF5C4] border border-amber-200 px-3 py-1.5 text-center text-[11px] font-medium text-amber-950">
            Demo preview only. No real messages are transmitted.
          </div>

          {!selectedAlert ? (
            <div className="rounded-lg bg-white p-4 text-xs text-[#526174] text-center">
              Select or load a sample alert in Step 1 to preview the WhatsApp message.
            </div>
          ) : (
            <div className="flex flex-col items-end">
              <div
                className={`w-full rounded-lg rounded-tr-none p-3 ${
                  statusToDisplay === 'Failed (Simulated)'
                    ? 'bg-red-50 border border-red-200'
                    : 'bg-[#D9FDD3]'
                }`}
              >
                <div className="bg-white/90 rounded p-3 border border-black/5">
                  <StructuredAlertBubble
                    alert={selectedAlert}
                    language={previewLanguage}
                  />
                </div>

                <div className="mt-2 flex items-center justify-end gap-1.5 text-[11px] text-[#526174] tabular-nums">
                  <span>
                    {latestMatchingDelivery
                      ? formatTime(latestMatchingDelivery.timestamp)
                      : formatTime(selectedAlert.lastUpdated)}
                  </span>
                  {statusToDisplay === 'Delivered (Simulated)' ? (
                    <CheckCheck className="h-3.5 w-3.5 text-[#2878B9]" />
                  ) : statusToDisplay === 'Sent (Simulated)' ? (
                    <CheckCheck className="h-3.5 w-3.5 text-[#526174]" />
                  ) : statusToDisplay === 'Failed (Simulated)' ? (
                    <AlertCircle className="h-3.5 w-3.5 text-red-700" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 text-[#526174]" />
                  )}
                  <span className="font-medium">{statusToDisplay}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
