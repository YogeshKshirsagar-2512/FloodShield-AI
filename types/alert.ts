import { SeverityLevel } from './event';

export type AlertLanguage = 'en' | 'hi' | 'mr';

export type AlertStatus = 'Draft (Simulated)' | 'Ready (Simulated)' | 'Dispatched (Simulated)';

export interface AlertTranslation {
  text: string;
  isFallbackTranslation: boolean;
  note: string;
}

export interface AlertSourceReference {
  name: string;
  url: string;
}

export interface GeneratedAlert {
  id: string;
  eventId: string;
  title: string;
  disasterType: string;
  affectedLocation: string;
  state: string;
  district: string;
  detectedAt: string;
  severity: SeverityLevel;
  riskScore: number;
  summary: string;
  rainfallInfo: string;
  riverLevelInfo: string;
  potentiallyAffectedAreas: string[];
  precautionaryInstructions: string[];
  activitiesToAvoid: string[];
  recommendedNextSteps: string[];
  sourceReferences: AlertSourceReference[];
  missingInfoNotice: string;
  lastUpdated: string;
  nextUpdateIntervalLabel: string;
  nextScheduledUpdateAt: string;
  generatedBy: 'groq' | 'fallback';
  modelName: string;
  language: AlertLanguage;
  translations: Partial<Record<AlertLanguage, AlertTranslation>>;
  editedBody?: string;
  status: AlertStatus;
  createdAt: string;
}

export type AgentStageStatus = 'Pending' | 'Processing' | 'Completed' | 'Failed';

export interface AgentStageItem {
  id: string;
  stepNumber: number;
  label: string;
  description: string;
  status: AgentStageStatus;
  detail?: string;
  timestamp?: string;
}
