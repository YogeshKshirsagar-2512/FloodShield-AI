'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  DatasetImportSummary,
  EventStatus,
  NormalizedFloodEvent,
  RawDatasetRecord,
} from '@/types/event';
import { AlertLanguage, GeneratedAlert } from '@/types/alert';
import { ActivityLogEntry, ActivityType, DataSourceItem } from '@/types/source';
import { WhatsAppDeliveryRecord } from '@/types/subscriber';
import { SystemSettings } from '@/types/settings';
import { AIReadySnapshot } from '@/types/data-prep';
import {
  clearAndResetSimulationState,
  createInitialSimulationState,
  loadSimulationState,
  saveSimulationState,
  SimulationPersistedState,
} from '@/lib/storage/local-storage';
import { PREDEFINED_MONITORED_NEWS_ITEMS } from '@/lib/data/sample-data';
import { processRecordsPipeline } from '@/lib/data/normalizer';
import { calculateSimulatedRiskScore } from '@/lib/risk/risk-scoring';

export interface IntegrationStatusResponse {
  groq: {
    configured: boolean;
    model: string;
    modeLabel: string;
  };
  n8n: {
    connected: boolean;
    statusLabel: string;
    webhookUrlConfigured: boolean;
    webhookUrlMasked: string | null;
    plannedStages: string[];
  };
  whatsapp: {
    connected: boolean;
    statusLabel: string;
    apiEndpointConfigured: boolean;
    accessTokenConfigured: boolean;
    phoneNumberIdConfigured: boolean;
    verifyTokenConfigured: boolean;
    apiEndpointMasked: string | null;
    phoneNumberIdMasked: string | null;
  };
  checkedAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
}

interface SimulationContextValue {
  state: SimulationPersistedState;
  hydrated: boolean;
  integrationStatus: IntegrationStatusResponse | null;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  setSelectedEventId: (id: string | null) => void;
  setActiveAlertId: (id: string | null) => void;
  addActivity: (type: ActivityType, title: string, description: string, badge?: string) => void;
  importProcessedDataset: (
    newEvents: NormalizedFloodEvent[],
    summary: DatasetImportSummary
  ) => void;
  simulateSourceMonitoring: () => Promise<{
    addedCount: number;
    excludedCount: number;
    items: RawDatasetRecord[];
  }>;
  registerCustomSource: (name: string, url: string, category?: DataSourceItem['category']) => void;
  toggleSourceStatus: (sourceId: string) => void;
  saveGeneratedAlert: (alert: GeneratedAlert) => void;
  updateAlertContent: (alertId: string, editedBody: string, language?: AlertLanguage) => void;
  deleteAlert: (alertId: string) => void;
  updateEventStatus: (eventId: string, status: EventStatus) => void;
  recordWhatsAppDeliveries: (records: WhatsAppDeliveryRecord[], alertId: string) => void;
  toggleSubscriber: (subscriberId: string) => void;
  updateSettings: (next: Partial<SystemSettings>) => void;
  publishAiReadySnapshot: (snapshot: AIReadySnapshot) => void;
  resetAllDemoData: () => void;
  refreshIntegrationStatus: () => Promise<void>;
}

const SimulationContext = createContext<SimulationContextValue | null>(null);

export function SimulationProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SimulationPersistedState>(() =>
    createInitialSimulationState()
  );
  const [hydrated, setHydrated] = useState(false);
  const [integrationStatus, setIntegrationStatus] =
    useState<IntegrationStatusResponse | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const refreshIntegrationStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/integrations', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as IntegrationStatusResponse;
        setIntegrationStatus(data);
      }
    } catch {
      // Non-fatal in offline demo
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const loaded = loadSimulationState();
      setState(loaded);
      setHydrated(true);
    });
    fetch('/api/integrations', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: IntegrationStatusResponse | null) => {
        if (active && data) {
          setIntegrationStatus(data);
        }
      })
      .catch(() => {
        // Non-fatal in offline demo
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (hydrated) {
      saveSimulationState(state);
    }
  }, [state, hydrated]);

  const makeActivity = (
    type: ActivityType,
    title: string,
    description: string,
    badge?: string
  ): ActivityLogEntry => ({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    type,
    title,
    description,
    badge,
  });

  const addActivity = useCallback(
    (type: ActivityType, title: string, description: string, badge?: string) => {
      setState((prev) => ({
        ...prev,
        activities: [makeActivity(type, title, description, badge), ...prev.activities].slice(
          0,
          100
        ),
      }));
    },
    []
  );

  const setSelectedEventId = useCallback((id: string | null) => {
    setState((prev) => ({ ...prev, selectedEventId: id }));
  }, []);

  const setActiveAlertId = useCallback((id: string | null) => {
    setState((prev) => ({ ...prev, activeAlertId: id }));
  }, []);

  const importProcessedDataset = useCallback(
    (newEvents: NormalizedFloodEvent[], summary: DatasetImportSummary) => {
      setState((prev) => {
        const mergedEvents = [...newEvents, ...prev.events];
        const logs: ActivityLogEntry[] = [
          makeActivity(
            'flood_filtered',
            `Flood-specific filter processed ${summary.fileName}`,
            `Accepted ${summary.floodRows} flood events; excluded ${summary.filteredOutNonFlood} non-flood, ${summary.invalidRows} incomplete, and ${summary.duplicateRows} duplicate rows.`,
            `${summary.floodRows} Flood`
          ),
          makeActivity(
            'dataset_uploaded',
            `CSV dataset imported: ${summary.fileName}`,
            `Detected ${summary.totalRows} rows (${(summary.fileSizeBytes / 1024).toFixed(1)} KB).`,
            'CSV Upload'
          ),
        ];

        return {
          ...prev,
          events: mergedEvents,
          importSummaries: [summary, ...prev.importSummaries],
          selectedEventId: newEvents[0]?.id ?? prev.selectedEventId,
          activities: [...logs, ...prev.activities].slice(0, 100),
        };
      });
    },
    []
  );

  const simulateSourceMonitoring = useCallback(async () => {
    // Timestamp the predefined sample items cleanly
    const nowIso = new Date().toISOString();
    const stampedItems = PREDEFINED_MONITORED_NEWS_ITEMS.map((item) => ({
      ...item,
      eventDate: nowIso,
      lastUpdated: nowIso,
    }));

    const result = processRecordsPipeline(stampedItems, {
      sourceOrigin: 'Simulated Source Monitor',
      isSynthetic: true,
      isVerifiedOperational: false,
      existingEvents: state.events,
      thresholds: state.settings.riskThresholds,
      weights: state.settings.riskWeights,
    });

    setState((prev) => {
      const updatedSources = prev.sources.map((src) =>
        src.status === 'Simulated Active'
          ? {
              ...src,
              lastCheckedAt: nowIso,
              recordsCollected:
                src.recordsCollected +
                (result.normalizedEvents.length > 0 ? 1 : 0),
            }
          : src
      );

      const newLogs: ActivityLogEntry[] = [
        makeActivity(
          'source_monitored',
          'Simulated source monitoring run completed',
          `Checked ${updatedSources.filter((s) => s.status === 'Simulated Active').length} demo sources using predefined sample bulletins. Added ${result.normalizedEvents.length} flood events; filtered ${result.excludedRecords.length} non-flood/duplicate items.`,
          'Predefined Demo'
        ),
      ];

      if (result.normalizedEvents.length > 0) {
        newLogs.unshift(
          makeActivity(
            'event_detected',
            `${result.normalizedEvents.length} simulated flood event(s) added from monitoring feed`,
            result.normalizedEvents
              .map((e) => `${e.location} (${e.severity}, Score ${e.riskScore})`)
              .join(' • '),
            'Simulated Event'
          )
        );
      }

      return {
        ...prev,
        sources: updatedSources,
        events: [...result.normalizedEvents, ...prev.events],
        selectedEventId:
          result.normalizedEvents[0]?.id ?? prev.selectedEventId,
        activities: [...newLogs, ...prev.activities].slice(0, 100),
      };
    });

    return {
      addedCount: result.normalizedEvents.length,
      excludedCount: result.excludedRecords.length,
      items: stampedItems,
    };
  }, [state.events, state.settings.riskThresholds, state.settings.riskWeights]);

  const registerCustomSource = useCallback(
    (name: string, url: string, category: DataSourceItem['category'] = 'Custom Registered URL') => {
      const newSource: DataSourceItem = {
        id: `src-custom-${Date.now()}`,
        name: name.trim(),
        category,
        url: url.trim(),
        status: 'Registered (Not Scraped)',
        lastCheckedAt: null,
        recordsCollected: 0,
        description:
          'Manually registered source URL placeholder for future n8n/scraping integration. No live scraping performed.',
        isDefault: false,
      };
      setState((prev) => ({
        ...prev,
        sources: [newSource, ...prev.sources],
        activities: [
          makeActivity(
            'source_monitored',
            `Registered future source URL: ${newSource.name}`,
            `Added ${newSource.url} as a configuration placeholder (live scraping disabled in simulation).`,
            'Registered'
          ),
          ...prev.activities,
        ].slice(0, 100),
      }));
    },
    []
  );

  const toggleSourceStatus = useCallback((sourceId: string) => {
    setState((prev) => ({
      ...prev,
      sources: prev.sources.map((s) => {
        if (s.id !== sourceId) return s;
        if (s.status === 'Registered (Not Scraped)') return s;
        return {
          ...s,
          status: s.status === 'Simulated Active' ? 'Paused' : 'Simulated Active',
        };
      }),
    }));
  }, []);

  const saveGeneratedAlert = useCallback((alert: GeneratedAlert) => {
    setState((prev) => ({
      ...prev,
      alerts: [alert, ...prev.alerts],
      activeAlertId: alert.id,
      events: prev.events.map((e) =>
        e.eventId === alert.eventId
          ? { ...e, status: 'Alert Generated (Simulated)' }
          : e
      ),
      activities: [
        makeActivity(
          'alert_generated',
          `AI alert generated (${alert.generatedBy === 'groq' ? 'Groq LLM' : 'Fallback'})`,
          `${alert.title} — Severity: ${alert.severity} (Score ${alert.riskScore}/100).`,
          alert.severity
        ),
        ...prev.activities,
      ].slice(0, 100),
    }));
  }, []);

  const updateAlertContent = useCallback(
    (alertId: string, editedBody: string, language?: AlertLanguage) => {
      setState((prev) => ({
        ...prev,
        alerts: prev.alerts.map((a) => {
          if (a.id !== alertId) return a;
          const targetLang = language ?? a.language;
          const existingTranslation = a.translations[targetLang];
          return {
            ...a,
            editedBody,
            language: targetLang,
            translations: {
              ...a.translations,
              [targetLang]: {
                text: editedBody,
                isFallbackTranslation:
                  existingTranslation?.isFallbackTranslation ?? false,
                note:
                  existingTranslation?.note ||
                  'Manually edited simulated alert text.',
              },
            },
            lastUpdated: new Date().toISOString(),
          };
        }),
      }));
    },
    []
  );

  const deleteAlert = useCallback((alertId: string) => {
    setState((prev) => ({
      ...prev,
      alerts: prev.alerts.filter((a) => a.id !== alertId),
      activeAlertId: prev.activeAlertId === alertId ? null : prev.activeAlertId,
    }));
  }, []);

  const updateEventStatus = useCallback((eventId: string, status: EventStatus) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id === eventId ? { ...e, status } : e)),
    }));
  }, []);

  const recordWhatsAppDeliveries = useCallback(
    (records: WhatsAppDeliveryRecord[], alertId: string) => {
      setState((prev) => {
        const deliveredCount = records.filter(
          (r) => r.status === 'Delivered (Simulated)' || r.status === 'Sent (Simulated)'
        ).length;
        const failedCount = records.filter(
          (r) => r.status === 'Failed (Simulated)'
        ).length;

        return {
          ...prev,
          deliveries: [...records, ...prev.deliveries],
          alerts: prev.alerts.map((a) =>
            a.id === alertId
              ? { ...a, status: 'Dispatched (Simulated)' }
              : a
          ),
          activities: [
            makeActivity(
              'whatsapp_sent',
              `WhatsApp delivery simulated (${records.length} recipient${records.length === 1 ? '' : 's'})`,
              `Simulated delivery results: ${deliveredCount} delivered/sent, ${failedCount} failed (local simulator only; no real WhatsApp messages sent).`,
              'WhatsApp Sim'
            ),
            ...prev.activities,
          ].slice(0, 100),
        };
      });
    },
    []
  );

  const toggleSubscriber = useCallback((subscriberId: string) => {
    setState((prev) => ({
      ...prev,
      subscribers: prev.subscribers.map((sub) =>
        sub.id === subscriberId
          ? { ...sub, subscribed: !sub.subscribed }
          : sub
      ),
    }));
  }, []);

  const updateSettings = useCallback((next: Partial<SystemSettings>) => {
    setState((prev) => {
      const merged: SystemSettings = {
        ...prev.settings,
        ...next,
        alertFrequencyMinutes: {
          ...prev.settings.alertFrequencyMinutes,
          ...(next.alertFrequencyMinutes || {}),
        },
        riskThresholds: {
          ...prev.settings.riskThresholds,
          ...(next.riskThresholds || {}),
        },
        riskWeights: {
          ...prev.settings.riskWeights,
          ...(next.riskWeights || {}),
        },
      };

      // Recompute risk scores on events using updated thresholds/weights
      const rescoredEvents = prev.events.map((ev) => {
        const res = calculateSimulatedRiskScore(
          {
            eventId: ev.eventId,
            disasterType: ev.disasterType,
            country: ev.country,
            state: ev.state,
            district: ev.district,
            location: ev.location,
            latitude: ev.latitude,
            longitude: ev.longitude,
            eventDate: ev.eventDate,
            rainfallMm: ev.rainfallMm,
            riverLevelM: ev.riverLevelM,
            floodSeverity: ev.reportedSeverity,
            description: ev.description,
            affectedPopulation: ev.affectedPopulation,
            sourceName: ev.sourceName,
            sourceUrl: ev.sourceUrl,
            sourceQuality: ev.sourceQuality,
            lastUpdated: ev.lastUpdated,
          },
          merged.riskThresholds,
          merged.riskWeights
        );
        return {
          ...ev,
          riskScore: res.riskScore,
          severity: res.severity,
          scoreBreakdown: res.breakdown,
          estimatedFromIncompleteData: res.estimatedFromIncompleteData,
          missingFields: res.missingFields,
        };
      });

      return {
        ...prev,
        settings: merged,
        events: rescoredEvents,
        activities: [
          makeActivity(
            'settings_updated',
            'System simulation settings updated',
            `Risk scoring thresholds/weights or alert cadence updated. Re-evaluated ${rescoredEvents.length} flood events.`,
            'Settings'
          ),
          ...prev.activities,
        ].slice(0, 100),
      };
    });
  }, []);

  const publishAiReadySnapshot = useCallback((snapshot: AIReadySnapshot) => {
    setState((prev) => ({
      ...prev,
      aiReadySnapshots: [snapshot, ...prev.aiReadySnapshots],
      activeAiReadySnapshot: snapshot,
      activities: [
        makeActivity(
          'flood_filtered',
          `Published AI-Ready Snapshot ${snapshot.version}`,
          `Dataset "${snapshot.datasetName}": ${snapshot.eligibleCount} eligible flood record(s) made available to AI Agent Workspace (${snapshot.reviewQueueCount} in review queue).`,
          snapshot.version
        ),
        ...prev.activities,
      ].slice(0, 100),
    }));
  }, []);

  const resetAllDemoData = useCallback(() => {
    const fresh = clearAndResetSimulationState();
    setState(fresh);
    pushToast({
      type: 'info',
      title: 'Demo data reset',
      description: 'Restored initial 18 synthetic flood records and cleared session history.',
    });
  }, [pushToast]);

  const value = useMemo<SimulationContextValue>(
    () => ({
      state,
      hydrated,
      integrationStatus,
      toasts,
      dismissToast,
      pushToast,
      setSelectedEventId,
      setActiveAlertId,
      addActivity,
      importProcessedDataset,
      simulateSourceMonitoring,
      registerCustomSource,
      toggleSourceStatus,
      saveGeneratedAlert,
      updateAlertContent,
      deleteAlert,
      updateEventStatus,
      recordWhatsAppDeliveries,
      toggleSubscriber,
      updateSettings,
      publishAiReadySnapshot,
      resetAllDemoData,
      refreshIntegrationStatus,
    }),
    [
      state,
      hydrated,
      integrationStatus,
      toasts,
      dismissToast,
      pushToast,
      setSelectedEventId,
      setActiveAlertId,
      addActivity,
      importProcessedDataset,
      simulateSourceMonitoring,
      registerCustomSource,
      toggleSourceStatus,
      saveGeneratedAlert,
      updateAlertContent,
      deleteAlert,
      updateEventStatus,
      recordWhatsAppDeliveries,
      toggleSubscriber,
      updateSettings,
      publishAiReadySnapshot,
      resetAllDemoData,
      refreshIntegrationStatus,
    ]
  );

  return (
    <SimulationContext.Provider value={value}>
      {children}
    </SimulationContext.Provider>
  );
}

export function useSimulation() {
  const ctx = useContext(SimulationContext);
  if (!ctx) {
    throw new Error('useSimulation must be used inside SimulationProvider');
  }
  return ctx;
}
