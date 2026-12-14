import { GeneratedAlert } from '@/types/alert';
import { NormalizedFloodEvent } from '@/types/event';

export interface N8nIntegrationStatus {
  connected: boolean;
  statusLabel: string;
  webhookUrlConfigured: boolean;
  webhookUrlMasked: string | null;
  plannedStages: string[];
}

export function getN8nIntegrationStatus(): N8nIntegrationStatus {
  const webhookUrl = process.env.N8N_WEBHOOK_URL?.trim() || '';
  const masked = webhookUrl
    ? `${webhookUrl.slice(0, 24)}...${webhookUrl.slice(-6)}`
    : null;

  return {
    connected: false,
    statusLabel: 'n8n: Not Connected (Simulation Mode)',
    webhookUrlConfigured: Boolean(webhookUrl),
    webhookUrlMasked: masked,
    plannedStages: [
      'Scheduled Trigger',
      'News/Data Collection',
      'Data Cleaning',
      'Flood Filtering',
      'AI Analysis',
      'Alert Generation',
      'WhatsApp Delivery',
    ],
  };
}

/**
 * Future integration contract for forwarding processed events / alerts to an n8n workflow.
 * Currently operates strictly in dry-run simulation mode and never pretends a live connection succeeded.
 */
export function buildN8nDryRunPayload(
  event: NormalizedFloodEvent,
  alert?: GeneratedAlert
) {
  return {
    simulationOnly: true,
    n8nWebhookConfigured: Boolean(process.env.N8N_WEBHOOK_URL?.trim()),
    intendedEndpointEnv: 'N8N_WEBHOOK_URL',
    payload: {
      source: 'FloodShield-AI-Simulation',
      eventId: event.eventId,
      location: `${event.location}, ${event.district}, ${event.state}`,
      simulatedSeverity: event.severity,
      simulatedRiskScore: event.riskScore,
      alertId: alert?.id ?? null,
      alertTitle: alert?.title ?? null,
      timestamp: new Date().toISOString(),
    },
  };
}
