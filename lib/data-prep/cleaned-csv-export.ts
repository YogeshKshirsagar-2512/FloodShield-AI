import { CleanedNewsRecord } from '@/types/data-prep';

function escapeCsvCell(val: string | number | null): string {
  const s = val === null ? '' : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function cleanedRecordsToCSV(records: CleanedNewsRecord[]): string {
  const headers = [
    'id',
    'source',
    'source_tier',
    'published_time',
    'date',
    'hour',
    'category',
    'disaster_type',
    'location',
    'title',
    'summary',
    'link',
    'scraped_time',
  ];

  const lines = [headers.join(',')];
  for (const r of records) {
    lines.push(
      [
        r.id,
        r.source,
        r.source_tier,
        r.published_time,
        r.date,
        r.hour,
        r.category,
        r.disaster_type,
        r.location,
        r.title,
        r.summary,
        r.link,
        r.scraped_time,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\n');
}
