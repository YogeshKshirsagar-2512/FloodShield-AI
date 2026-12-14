import { RawDatasetRecord } from '@/types/event';

export function buildDedupeKey(record: RawDatasetRecord): string {
  const loc = (record.location || record.district || record.state || '')
    .trim()
    .toLowerCase();
  const date = (record.eventDate || '').trim().slice(0, 10);
  const type = (record.disasterType || 'flood').trim().toLowerCase();
  return `${loc}|${date}|${type}`;
}

export interface DedupeResult {
  isDuplicate: boolean;
  reason: string;
}

export function checkDuplicateRecord(
  record: RawDatasetRecord,
  seenEventIds: Set<string>,
  seenKeys: Set<string>
): DedupeResult {
  const cleanId = (record.eventId || '').trim().toLowerCase();
  if (cleanId && seenEventIds.has(cleanId)) {
    return {
      isDuplicate: true,
      reason: `Duplicate Event ID "${record.eventId}" already exists in pipeline`,
    };
  }

  const key = buildDedupeKey(record);
  if (key !== '||' && seenKeys.has(key)) {
    return {
      isDuplicate: true,
      reason: `Duplicate location + date + disaster signature (${record.location || record.district}, ${record.eventDate.slice(0, 10)})`,
    };
  }

  if (cleanId) seenEventIds.add(cleanId);
  if (key !== '||') seenKeys.add(key);

  return {
    isDuplicate: false,
    reason: '',
  };
}
