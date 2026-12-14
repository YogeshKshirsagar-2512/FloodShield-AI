import { SeverityLevel } from '@/types/event';
import { AlertFrequencyRules } from '@/types/settings';

export const DEFAULT_ALERT_FREQUENCY_MINUTES: AlertFrequencyRules = {
  Low: 360,     // Every 6 hours
  Moderate: 180, // Every 3 hours
  High: 60,      // Every 1 hour
  Severe: 30,    // Every 30 minutes
};

export function formatIntervalLabel(minutes: number): string {
  if (minutes < 60) {
    return `Every ${minutes} minutes (demo configuration)`;
  }
  const hours = minutes / 60;
  if (Number.isInteger(hours)) {
    return hours === 1
      ? 'Every 1 hour (demo configuration)'
      : `Every ${hours} hours (demo configuration)`;
  }
  return `Every ${minutes} minutes (demo configuration)`;
}

export function computeNextSimulatedUpdate(
  severity: SeverityLevel,
  rules: AlertFrequencyRules = DEFAULT_ALERT_FREQUENCY_MINUTES,
  baseDate: Date = new Date()
): { intervalMinutes: number; intervalLabel: string; nextScheduledUpdateAt: string } {
  const intervalMinutes = rules[severity] ?? DEFAULT_ALERT_FREQUENCY_MINUTES[severity];
  const nextDate = new Date(baseDate.getTime() + intervalMinutes * 60_000);
  return {
    intervalMinutes,
    intervalLabel: formatIntervalLabel(intervalMinutes),
    nextScheduledUpdateAt: nextDate.toISOString(),
  };
}
