import { DatasetImportSummary, NormalizedFloodEvent } from '@/types/event';
import { GeneratedAlert } from '@/types/alert';
import { ActivityLogEntry, DataSourceItem } from '@/types/source';
import { SimulatedSubscriber, WhatsAppDeliveryRecord } from '@/types/subscriber';
import { SystemSettings } from '@/types/settings';
import { AIReadySnapshot } from '@/types/data-prep';
import {
  DEFAULT_DATA_SOURCES,
  DEFAULT_SUBSCRIBERS,
  INITIAL_ACTIVITY_LOGS,
  SYNTHETIC_DEMO_RECORDS,
} from '@/lib/data/sample-data';
import { processRecordsPipeline } from '@/lib/data/normalizer';
import { DEFAULT_ALERT_FREQUENCY_MINUTES } from '@/lib/alerts/alert-frequency';
import {
  DEFAULT_RISK_THRESHOLDS,
  DEFAULT_RISK_WEIGHTS,
} from '@/lib/risk/risk-scoring';

export const STORAGE_KEY = 'floodshield_ai_sim_state_v1';

export interface SimulationPersistedState {
  events: NormalizedFloodEvent[];
  importSummaries: DatasetImportSummary[];
  sources: DataSourceItem[];
  alerts: GeneratedAlert[];
  deliveries: WhatsAppDeliveryRecord[];
  subscribers: SimulatedSubscriber[];
  activities: ActivityLogEntry[];
  settings: SystemSettings;
  selectedEventId: string | null;
  activeAlertId: string | null;
  aiReadySnapshots: AIReadySnapshot[];
  activeAiReadySnapshot: AIReadySnapshot | null;
}

export const DEFAULT_SETTINGS: SystemSettings = {
  llmProvider: 'groq',
  defaultLanguage: 'en',
  alertFrequencyMinutes: { ...DEFAULT_ALERT_FREQUENCY_MINUTES },
  riskThresholds: { ...DEFAULT_RISK_THRESHOLDS },
  riskWeights: { ...DEFAULT_RISK_WEIGHTS },
  demoMode: true,
  simulateDeliveryFailureRate: 0,
};

export function createInitialSimulationState(): SimulationPersistedState {
  const processed = processRecordsPipeline(SYNTHETIC_DEMO_RECORDS, {
    sourceOrigin: 'Demo Dataset (Synthetic)',
    isSynthetic: true,
    isVerifiedOperational: false,
    thresholds: DEFAULT_RISK_THRESHOLDS,
    weights: DEFAULT_RISK_WEIGHTS,
  });

  return {
    events: processed.normalizedEvents,
    importSummaries: [],
    sources: DEFAULT_DATA_SOURCES.map((s) => ({ ...s })),
    alerts: [],
    deliveries: [],
    subscribers: DEFAULT_SUBSCRIBERS.map((s) => ({ ...s })),
    activities: INITIAL_ACTIVITY_LOGS.map((a) => ({ ...a })),
    settings: { ...DEFAULT_SETTINGS },
    selectedEventId: processed.normalizedEvents[0]?.id ?? null,
    activeAlertId: null,
    aiReadySnapshots: [],
    activeAiReadySnapshot: null,
  };
}

export function loadSimulationState(): SimulationPersistedState {
  if (typeof window === 'undefined') {
    return createInitialSimulationState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialSimulationState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<SimulationPersistedState>;
    const initial = createInitialSimulationState();
    return {
      events: Array.isArray(parsed.events) ? parsed.events : initial.events,
      importSummaries: Array.isArray(parsed.importSummaries)
        ? parsed.importSummaries
        : [],
      sources: Array.isArray(parsed.sources) ? parsed.sources : initial.sources,
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
      deliveries: Array.isArray(parsed.deliveries) ? parsed.deliveries : [],
      subscribers: Array.isArray(parsed.subscribers)
        ? parsed.subscribers
        : initial.subscribers,
      activities: Array.isArray(parsed.activities)
        ? parsed.activities
        : initial.activities,
      settings: parsed.settings
        ? {
            ...DEFAULT_SETTINGS,
            ...parsed.settings,
            alertFrequencyMinutes: {
              ...DEFAULT_ALERT_FREQUENCY_MINUTES,
              ...(parsed.settings.alertFrequencyMinutes || {}),
            },
            riskThresholds: {
              ...DEFAULT_RISK_THRESHOLDS,
              ...(parsed.settings.riskThresholds || {}),
            },
            riskWeights: {
              ...DEFAULT_RISK_WEIGHTS,
              ...(parsed.settings.riskWeights || {}),
            },
          }
        : initial.settings,
      selectedEventId:
        parsed.selectedEventId ?? initial.selectedEventId,
      activeAlertId: parsed.activeAlertId ?? null,
      aiReadySnapshots: Array.isArray(parsed.aiReadySnapshots)
        ? parsed.aiReadySnapshots
        : [],
      activeAiReadySnapshot: parsed.activeAiReadySnapshot ?? null,
    };
  } catch {
    return createInitialSimulationState();
  }
}

export function saveSimulationState(state: SimulationPersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully in demo mode
  }
}

export function clearAndResetSimulationState(): SimulationPersistedState {
  const fresh = createInitialSimulationState();
  fresh.activities = [
    {
      id: `act-reset-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'demo_reset',
      title: 'Demonstration state reset to defaults',
      description:
        'Restored 18 synthetic flood records, default demo sources, fictional area users, and cleared session alert history.',
      badge: 'Reset',
    },
    ...fresh.activities,
  ];
  saveSimulationState(fresh);
  return fresh;
}
