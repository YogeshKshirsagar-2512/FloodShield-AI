import Papa from 'papaparse';
import {
  CleanedNewsRecord,
  RawDatasetMetadata,
  RawNewsRecord,
} from '@/types/data-prep';

export const RAW_NEWS_COLUMNS = [
  'source',
  'source_tier',
  'title',
  'summary',
  'link',
  'published_time',
  'scraped_time',
  'category',
  'disaster_type',
  'location',
] as const;

export function parseRawNewsCSV(
  csvText: string,
  datasetName = 'news.csv'
): { records: RawNewsRecord[]; metadata: RawDatasetMetadata } {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const columns = parsed.meta.fields || [...RAW_NEWS_COLUMNS];
  const records: RawNewsRecord[] = (parsed.data || []).map((row, idx) => ({
    rowIndex: idx + 1,
    source: (row.source ?? '').toString(),
    source_tier: (row.source_tier ?? '').toString(),
    title: (row.title ?? '').toString(),
    summary: (row.summary ?? '').toString(),
    link: (row.link ?? '').toString(),
    published_time: (row.published_time ?? '').toString(),
    scraped_time: (row.scraped_time ?? '').toString(),
    category: (row.category ?? '').toString(),
    disaster_type: (row.disaster_type ?? '').toString(),
    location: (row.location ?? '').toString(),
  }));

  const sourceMap = new Map<string, number>();
  const categoryMap = new Map<string, number>();
  const dates: string[] = [];

  for (const r of records) {
    const src = r.source.trim() || 'Unspecified';
    sourceMap.set(src, (sourceMap.get(src) || 0) + 1);

    const cat = r.category.trim() || 'Unspecified';
    categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);

    if (r.published_time.trim()) {
      dates.push(r.published_time.trim());
    }
  }

  dates.sort();

  const metadata: RawDatasetMetadata = {
    datasetName,
    fileFormat: 'CSV (UTF-8)',
    totalRecords: records.length,
    columnCount: columns.length,
    columns,
    sourceDistribution: Array.from(sourceMap.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count),
    categoryDistribution: Array.from(categoryMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count),
    dateRange: {
      earliest: dates[0] || 'N/A',
      latest: dates[dates.length - 1] || 'N/A',
    },
    importedAt: new Date().toISOString(),
  };

  return { records, metadata };
}

export function parseSuppliedCleanedCSV(csvText: string): CleanedNewsRecord[] {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  return (parsed.data || []).map((row, idx) => {
    const loc = (row.location ?? '').toString().trim();
    const dtype = (row.disaster_type ?? '').toString().trim();
    const sum = (row.summary ?? '').toString().trim();
    const hr = Number(row.hour);
    return {
      id: (row.id ?? `clean-${idx + 1}`).toString().trim(),
      rowIndex: idx + 1,
      source: (row.source ?? '').toString().trim(),
      source_tier: (row.source_tier ?? '').toString().trim(),
      published_time: (row.published_time ?? '').toString().trim(),
      original_published_time: (row.published_time ?? '').toString().trim(),
      date: (row.date ?? '').toString().trim(),
      hour: Number.isFinite(hr) ? hr : null,
      category: (row.category ?? '').toString().trim(),
      disaster_type: dtype,
      location: loc,
      title: (row.title ?? '').toString().trim(),
      summary: sum,
      link: (row.link ?? '').toString().trim(),
      scraped_time: (row.scraped_time ?? '').toString().trim(),
      originalLocationEmpty: loc === '' || loc === 'Unknown',
      originalDisasterTypeEmpty: dtype === '' || dtype === 'N/A',
      hasMissingSummary: sum === '',
      hasInvalidUrl: false,
      hasInvalidDate: false,
      validationNotes: [],
    };
  });
}
