import { AlertLanguage } from './alert';

export interface AlertFrequencyRules {
  Low: number;
  Moderate: number;
  High: number;
  Severe: number;
}

export interface RiskThresholds {
  moderateMin: number;
  highMin: number;
  severeMin: number;
}

export interface RiskWeights {
  rainfallMax: number;
  riverLevelMax: number;
  severityHintMax: number;
  populationContextMax: number;
}

export interface SystemSettings {
  llmProvider: 'groq' | 'fallback';
  defaultLanguage: AlertLanguage;
  alertFrequencyMinutes: AlertFrequencyRules;
  riskThresholds: RiskThresholds;
  riskWeights: RiskWeights;
  demoMode: boolean;
  simulateDeliveryFailureRate: number;
}

export interface ServerIntegrationStatus {
  groqConfigured: boolean;
  groqModel: string;
  n8nConfigured: boolean;
  n8nWebhookMasked: string | null;
  whatsappConfigured: boolean;
  whatsappApiEndpointMasked: string | null;
  whatsappPhoneNumberIdMasked: string | null;
}
