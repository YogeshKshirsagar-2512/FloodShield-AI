export type DataSourceCategory =
  | 'National Disaster Authority'
  | 'Hydrological Agency'
  | 'Meteorological Agency'
  | 'State Disaster Authority'
  | 'News Website (Simulated)'
  | 'Custom Registered URL';

export type DataSourceStatus =
  | 'Simulated Active'
  | 'Registered (Not Scraped)'
  | 'Paused';

export interface DataSourceItem {
  id: string;
  name: string;
  category: DataSourceCategory;
  url: string;
  status: DataSourceStatus;
  lastCheckedAt: string | null;
  recordsCollected: number;
  description: string;
  isDefault: boolean;
}

export type ActivityType =
  | 'dataset_uploaded'
  | 'flood_filtered'
  | 'source_monitored'
  | 'event_detected'
  | 'agent_run'
  | 'alert_generated'
  | 'whatsapp_sent'
  | 'settings_updated'
  | 'demo_reset';

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  type: ActivityType;
  title: string;
  description: string;
  badge?: string;
}
