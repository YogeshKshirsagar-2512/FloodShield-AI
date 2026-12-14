import {
  DataQualityProfile,
  MissingValueColumnReport,
  QualityIssueBucket,
  RawNewsRecord,
} from '@/types/data-prep';
import { RAW_NEWS_COLUMNS } from './raw-data-loader';
import { md5Hex } from './md5';

function isValidHttpUrl(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return false;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidDateString(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return false;
  const normalized = trimmed.includes('T')
    ? trimmed
    : trimmed.replace(' ', 'T');
  const d = new Date(normalized);
  return !Number.isNaN(d.getTime());
}

export function analyzeDataQuality(records: RawNewsRecord[]): DataQualityProfile {
  const total = records.length;

  const columnReports: MissingValueColumnReport[] = RAW_NEWS_COLUMNS.map(
    (col) => {
      let missingCount = 0;
      let placeholderCount = 0;
      for (const r of records) {
        const val = (r[col] ?? '').toString().trim();
        if (!val) {
          missingCount++;
        } else if (
          val === 'Unknown' ||
          val === 'N/A' ||
          val.toLowerCase() === 'nan' ||
          val.toLowerCase() === 'none'
        ) {
          placeholderCount++;
        }
      }
      const pct = total > 0 ? Number(((missingCount / total) * 100).toFixed(1)) : 0;
      const status: MissingValueColumnReport['status'] =
        pct >= 25
          ? 'High Missing Rate'
          : missingCount > 0
          ? 'Needs Attention'
          : 'Complete';

      return {
        column: col,
        totalRecords: total,
        missingCount,
        missingPercentage: pct,
        placeholderCount,
        status,
      };
    }
  );

  const missingAnyRows = new Set<number>();
  const missingSummaryRows: number[] = [];
  const missingLocationRows: number[] = [];
  const missingDisasterTypeRows: number[] = [];
  const invalidFormatRows: number[] = [];
  const invalidDateRows: number[] = [];
  const duplicateRows: number[] = [];

  const seenLinks = new Set<string>();
  const seenSourceTitle = new Set<string>();
  const seenIds = new Set<string>();

  let totalDetectedIssues = 0;

  for (const r of records) {
    let rowHasMissing = false;

    for (const col of RAW_NEWS_COLUMNS) {
      const val = (r[col] ?? '').toString().trim();
      if (!val) {
        rowHasMissing = true;
        totalDetectedIssues++;
      }
    }

    if (rowHasMissing) {
      missingAnyRows.add(r.rowIndex);
    }

    if (!r.summary.trim()) {
      missingSummaryRows.push(r.rowIndex);
    }
    if (!r.location.trim()) {
      missingLocationRows.push(r.rowIndex);
    }
    if (!r.disaster_type.trim()) {
      missingDisasterTypeRows.push(r.rowIndex);
    }

    if (r.link.trim() && !isValidHttpUrl(r.link)) {
      invalidFormatRows.push(r.rowIndex);
      totalDetectedIssues++;
    }

    if (!isValidDateString(r.published_time) || !isValidDateString(r.scraped_time)) {
      invalidDateRows.push(r.rowIndex);
      totalDetectedIssues++;
    }

    const cleanLink = r.link.trim();
    const titleKey = r.title
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .replace(/[^a-z0-9 ]/g, '')
      .trim();
    const srcTitleKey = `${r.source.trim().toLowerCase()}|${titleKey}`;
    const artId = cleanLink ? md5Hex(cleanLink).slice(0, 10) : '';

    if (
      (cleanLink && seenLinks.has(cleanLink)) ||
      (titleKey && seenSourceTitle.has(srcTitleKey)) ||
      (artId && seenIds.has(artId))
    ) {
      duplicateRows.push(r.rowIndex);
      totalDetectedIssues++;
    } else {
      if (cleanLink) seenLinks.add(cleanLink);
      if (titleKey) seenSourceTitle.add(srcTitleKey);
      if (artId) seenIds.add(artId);
    }
  }

  const issueBuckets: QualityIssueBucket[] = [
    {
      category: 'missing_values',
      label: 'Missing Values (Any Field)',
      description: 'Records with one or more blank required or metadata fields.',
      issueCount: columnReports.reduce((acc, c) => acc + c.missingCount, 0),
      affectedRowIndices: Array.from(missingAnyRows).sort((a, b) => a - b),
    },
    {
      category: 'incomplete_descriptions',
      label: 'Missing Summary / Incomplete Descriptions',
      description: 'Articles where summary text is blank or missing.',
      issueCount: missingSummaryRows.length,
      affectedRowIndices: missingSummaryRows,
    },
    {
      category: 'missing_location',
      label: 'Missing Location',
      description: 'Records where location could not be extracted from URL or headline.',
      issueCount: missingLocationRows.length,
      affectedRowIndices: missingLocationRows,
    },
    {
      category: 'missing_disaster_type',
      label: 'Missing Disaster Type',
      description: 'Articles without an explicit disaster classification tag.',
      issueCount: missingDisasterTypeRows.length,
      affectedRowIndices: missingDisasterTypeRows,
    },
    {
      category: 'invalid_formats',
      label: 'Invalid URL Formats',
      description: 'Records with malformed or non-HTTP article links.',
      issueCount: invalidFormatRows.length,
      affectedRowIndices: invalidFormatRows,
    },
    {
      category: 'invalid_dates',
      label: 'Invalid Publication / Scrape Dates',
      description: 'Rows with unparseable published_time or scraped_time values.',
      issueCount: invalidDateRows.length,
      affectedRowIndices: invalidDateRows,
    },
    {
      category: 'duplicate_records',
      label: 'Duplicate Records',
      description: 'Repeated article URLs, IDs, or source + normalized headline pairs.',
      issueCount: duplicateRows.length,
      affectedRowIndices: duplicateRows,
    },
  ];

  // Unique records that have ANY issue (missing fields, invalid formats, invalid dates, duplicates)
  const anyIssueRecords = new Set<number>([
    ...missingAnyRows,
    ...invalidFormatRows,
    ...invalidDateRows,
    ...duplicateRows,
  ]);

  return {
    totalRecordsChecked: total,
    recordsWithMissingFields: missingAnyRows.size,
    recordsWithoutIssues: Math.max(0, total - anyIssueRecords.size),
    totalDetectedIssues,
    columnReports,
    issueBuckets,
  };
}
