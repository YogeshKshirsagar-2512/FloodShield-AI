import {
  CleanedNewsRecord,
  ComparisonIndicatorRow,
  RawNewsRecord,
  ReproducibilityReport,
  UnreconciledRecord,
} from '@/types/data-prep';
import { md5Hex } from './md5';

function normalizeWhitespace(val: string): string {
  return (val || '').replace(/\s+/g, ' ').trim();
}

function isValidHttpUrl(val: string): boolean {
  if (!val) return false;
  try {
    const u = new URL(val);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function standardizeDateParts(rawDate: string): {
  valid: boolean;
  isoTimestamp: string;
  dateStr: string;
  hour: number | null;
} {
  const trimmed = normalizeWhitespace(rawDate);
  if (!trimmed) {
    return { valid: false, isoTimestamp: '', dateStr: '', hour: null };
  }

  // Parse formats like "2026-11-17 11:45:12" deterministically without local timezone drift
  const match = trimmed.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/
  );
  if (match) {
    const [, y, m, d, hh = '00', mm = '00', ss = '00'] = match;
    const hrNum = Number(hh);
    const check = new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}Z`);
    if (!Number.isNaN(check.getTime()) && hrNum >= 0 && hrNum <= 23) {
      return {
        valid: true,
        isoTimestamp: `${y}-${m}-${d} ${hh}:${mm}:${ss}`,
        dateStr: `${y}-${m}-${d}`,
        hour: hrNum,
      };
    }
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getUTCFullYear();
    const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
    const d = String(parsed.getUTCDate()).padStart(2, '0');
    const hh = String(parsed.getUTCHours()).padStart(2, '0');
    const mm = String(parsed.getUTCMinutes()).padStart(2, '0');
    const ss = String(parsed.getUTCSeconds()).padStart(2, '0');
    return {
      valid: true,
      isoTimestamp: `${y}-${m}-${d} ${hh}:${mm}:${ss}`,
      dateStr: `${y}-${m}-${d}`,
      hour: parsed.getUTCHours(),
    };
  }

  return { valid: false, isoTimestamp: trimmed, dateStr: '', hour: null };
}

export interface DataCleaningExecutionResult {
  cleanedRecords: CleanedNewsRecord[];
  droppedForMissingRequired: { rowIndex: number; reason: string; title: string }[];
  operationLog: string[];
}

/**
 * Mirrors the Python cleaning.py pipeline:
 * 1. Tidy whitespace on text columns
 * 2. Drop rows missing title, link, or valid published_time (logging any drops)
 * 3. Standardize dates while preserving original_published_time
 * 4. Apply explicit missing-value policies (location -> "Unknown", disaster_type -> "N/A", summary retained & flagged)
 * 5. Derive id = md5(link)[:10], date, hour
 * 6. Sort newest first by published_time
 */
export function runDataCleaningPipeline(
  rawRecords: RawNewsRecord[]
): DataCleaningExecutionResult {
  const operationLog: string[] = [];
  const droppedForMissingRequired: {
    rowIndex: number;
    reason: string;
    title: string;
  }[] = [];

  operationLog.push(
    `[Operation 1] Text normalization started across ${rawRecords.length} raw records.`
  );

  const cleanedRecords: CleanedNewsRecord[] = [];
  let missingLocationCount = 0;
  let missingDisasterTypeCount = 0;
  let missingSummaryCount = 0;
  let invalidUrlCount = 0;

  for (const r of rawRecords) {
    const title = normalizeWhitespace(r.title);
    const summary = normalizeWhitespace(r.summary);
    const rawLocation = normalizeWhitespace(r.location);
    const rawDisasterType = normalizeWhitespace(r.disaster_type);
    const link = normalizeWhitespace(r.link);
    const source = normalizeWhitespace(r.source);
    const source_tier = normalizeWhitespace(r.source_tier);
    const category = normalizeWhitespace(r.category) || 'Other';

    const pub = standardizeDateParts(r.published_time);
    const scr = standardizeDateParts(r.scraped_time);

    if (!title || !link) {
      droppedForMissingRequired.push({
        rowIndex: r.rowIndex,
        reason: !title ? 'Missing title' : 'Missing link',
        title: title || '(empty title)',
      });
      continue;
    }

    if (!pub.valid) {
      droppedForMissingRequired.push({
        rowIndex: r.rowIndex,
        reason: 'Invalid or missing published_time',
        title,
      });
      continue;
    }

    const originalLocationEmpty = rawLocation === '';
    const originalDisasterTypeEmpty = rawDisasterType === '';
    const hasMissingSummary = summary === '';
    const hasInvalidUrl = !isValidHttpUrl(link);

    if (originalLocationEmpty) missingLocationCount++;
    if (originalDisasterTypeEmpty) missingDisasterTypeCount++;
    if (hasMissingSummary) missingSummaryCount++;
    if (hasInvalidUrl) invalidUrlCount++;

    const location = originalLocationEmpty ? 'Unknown' : rawLocation;
    const disaster_type = originalDisasterTypeEmpty ? 'N/A' : rawDisasterType;

    const validationNotes: string[] = [];
    if (originalLocationEmpty) {
      validationNotes.push('Location blank -> filled with "Unknown" placeholder');
    }
    if (originalDisasterTypeEmpty) {
      validationNotes.push('Disaster type blank -> filled with "N/A" placeholder');
    }
    if (hasMissingSummary) {
      validationNotes.push('Summary missing -> retained as blank & flagged for review');
    }
    if (hasInvalidUrl) {
      validationNotes.push('Link URL format invalid');
    }

    cleanedRecords.push({
      id: md5Hex(link).slice(0, 10),
      rowIndex: r.rowIndex,
      source,
      source_tier,
      published_time: pub.isoTimestamp,
      original_published_time: r.published_time,
      date: pub.dateStr,
      hour: pub.hour,
      category,
      disaster_type,
      location,
      title,
      summary,
      link,
      scraped_time: scr.valid ? scr.isoTimestamp : normalizeWhitespace(r.scraped_time),
      originalLocationEmpty,
      originalDisasterTypeEmpty,
      hasMissingSummary,
      hasInvalidUrl,
      hasInvalidDate: !pub.valid,
      validationNotes,
    });
  }

  // Sort newest first by published_time (matching df.sort_values("published_time", ascending=False))
  cleanedRecords.sort((a, b) =>
    b.published_time.localeCompare(a.published_time)
  );

  operationLog.push(
    `[Operation 2] Validated titles, links, and dates: ${cleanedRecords.length} passed, ${droppedForMissingRequired.length} dropped, ${invalidUrlCount} URL warnings.`
  );
  operationLog.push(
    `[Operation 3] Standardized published_time and scraped_time timestamps while preserving original timestamps.`
  );
  operationLog.push(
    `[Operation 4] Missing-value policy applied: ${missingLocationCount} locations -> "Unknown", ${missingDisasterTypeCount} disaster_type -> "N/A", ${missingSummaryCount} missing summaries retained & flagged.`
  );
  operationLog.push(
    `[Operation 5] Derived deterministic MD5 article IDs, publication date, and publication hour.`
  );

  return {
    cleanedRecords,
    droppedForMissingRequired,
    operationLog,
  };
}

export function buildBeforeAfterComparison(
  rawRecords: RawNewsRecord[],
  scriptCleaned: CleanedNewsRecord[],
  suppliedCleaned: CleanedNewsRecord[]
): ComparisonIndicatorRow[] {
  const count = <T,>(arr: T[], pred: (x: T) => boolean) =>
    arr.filter(pred).length;

  return [
    {
      indicator: 'Total records',
      rawValue: rawRecords.length,
      scriptCleanedValue: scriptCleaned.length,
      suppliedCleanedValue: suppliedCleaned.length,
    },
    {
      indicator: 'Missing summary',
      rawValue: count(rawRecords, (r) => !r.summary.trim()),
      scriptCleanedValue: count(scriptCleaned, (r) => !r.summary.trim()),
      suppliedCleanedValue: count(suppliedCleaned, (r) => !r.summary.trim()),
    },
    {
      indicator: 'Missing location (null / blank)',
      rawValue: count(rawRecords, (r) => !r.location.trim()),
      scriptCleanedValue: count(scriptCleaned, (r) => !r.location.trim()),
      suppliedCleanedValue: count(suppliedCleaned, (r) => !r.location.trim()),
    },
    {
      indicator: 'Unknown location placeholders',
      rawValue: count(rawRecords, (r) => r.location.trim() === 'Unknown'),
      scriptCleanedValue: count(
        scriptCleaned,
        (r) => r.location.trim() === 'Unknown'
      ),
      suppliedCleanedValue: count(
        suppliedCleaned,
        (r) => r.location.trim() === 'Unknown'
      ),
    },
    {
      indicator: 'Missing / N/A disaster type',
      rawValue: count(rawRecords, (r) => !r.disaster_type.trim()),
      scriptCleanedValue: count(
        scriptCleaned,
        (r) => !r.disaster_type.trim() || r.disaster_type.trim() === 'N/A'
      ),
      suppliedCleanedValue: count(
        suppliedCleaned,
        (r) => !r.disaster_type.trim() || r.disaster_type.trim() === 'N/A'
      ),
    },
    {
      indicator: 'Disaster category count',
      rawValue: count(rawRecords, (r) => r.category.trim() === 'Disaster'),
      scriptCleanedValue: count(
        scriptCleaned,
        (r) => r.category.trim() === 'Disaster'
      ),
      suppliedCleanedValue: count(
        suppliedCleaned,
        (r) => r.category.trim() === 'Disaster'
      ),
    },
  ];
}

export function buildReproducibilityReport(
  rawRecords: RawNewsRecord[],
  scriptCleaned: CleanedNewsRecord[],
  suppliedCleaned: CleanedNewsRecord[]
): ReproducibilityReport {
  const rawLinks = new Set(rawRecords.map((r) => r.link.trim()).filter(Boolean));
  const suppliedLinks = new Set(
    suppliedCleaned.map((r) => r.link.trim()).filter(Boolean)
  );

  let matchingUrls = 0;
  for (const l of suppliedLinks) {
    if (rawLinks.has(l)) matchingUrls++;
  }

  let cleanedOnlyUrls = 0;
  for (const l of suppliedLinks) {
    if (!rawLinks.has(l)) cleanedOnlyUrls++;
  }

  const unreconciledRecords: UnreconciledRecord[] = rawRecords
    .filter((r) => !suppliedLinks.has(r.link.trim()))
    .map((r) => ({
      rowIndex: r.rowIndex,
      title: r.title.trim(),
      source: r.source.trim(),
      link: r.link.trim(),
      published_time: r.published_time.trim(),
      category: r.category.trim(),
      status: 'Requires reconciliation',
    }));

  const scriptMatchesSupplied = scriptCleaned.length === suppliedCleaned.length;

  return {
    rawCount: rawRecords.length,
    suppliedCleanCount: suppliedCleaned.length,
    matchingUrls,
    absentFromSuppliedCleanCount: unreconciledRecords.length,
    cleanedOnlyUrls,
    reRunScriptCount: scriptCleaned.length,
    scriptMatchesSupplied,
    explanation: scriptMatchesSupplied
      ? 'Re-running the implemented cleaning logic matches the supplied cleaned snapshot row count.'
      : `Re-running the documented cleaning script logic against ${rawRecords.length} raw records retains ${scriptCleaned.length} records, whereas the supplied clean_news.csv snapshot contains ${suppliedCleaned.length} records. The ${unreconciledRecords.length} absent raw records cannot be explained by the documented cleaning script alone and are flagged for provenance reconciliation.`,
    unreconciledRecords,
  };
}
