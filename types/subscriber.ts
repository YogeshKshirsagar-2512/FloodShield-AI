import { AlertLanguage } from './alert';

export type SimulatedDeliveryStatus =
  | 'Queued'
  | 'Sent (Simulated)'
  | 'Delivered (Simulated)'
  | 'Failed (Simulated)';

export interface SimulatedSubscriber {
  id: string;
  name: string;
  fictionalHandle: string;
  district: string;
  state: string;
  location: string;
  preferredLanguage: AlertLanguage;
  subscribed: boolean;
}

export interface WhatsAppDeliveryRecord {
  id: string;
  alertId: string;
  eventId: string;
  recipientId: string;
  recipientName: string;
  recipientHandle: string;
  recipientDistrict: string;
  recipientLocation: string;
  language: AlertLanguage;
  messageText: string;
  status: SimulatedDeliveryStatus;
  timestamp: string;
  simulatedLatencyMs: number;
  note: string;
}
