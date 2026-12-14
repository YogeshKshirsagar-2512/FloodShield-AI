import {
  CleanedNewsRecord,
  DuplicateDetectionResult,
  DuplicatePair,
} from '@/types/data-prep';

function buildTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^a-z0-9 ]/g, '')
    .trim();
}

export function detectDuplicates(
  records: CleanedNewsRecord[]
): DuplicateDetectionResult {
  const seenUrl = new Map<string, CleanedNewsRecord>();
  const seenSourceTitle = new Map<string, CleanedNewsRecord>();
  const seenId = new Map<string, CleanedNewsRecord>();

  const pairs: DuplicatePair[] = [];
  const deduplicatedRecords: CleanedNewsRecord[] = [];

  let duplicateUrlCount = 0;
  let duplicateHeadlineCount = 0;
  let duplicateIdCount = 0;

  for (const rec of records) {
    const cleanUrl = rec.link.trim().toLowerCase();
    const titleKey = buildTitleKey(rec.title);
    const srcTitleKey = `${rec.source.trim().toLowerCase()}|${titleKey}`;

    if (cleanUrl && seenUrl.has(cleanUrl)) {
      const primary = seenUrl.get(cleanUrl)!;
      duplicateUrlCount++;
      pairs.push({
        id: `dup-url-${rec.rowIndex}-${primary.rowIndex}`,
        articleTitle: rec.title,
        source: rec.source,
        originalUrl: primary.link,
        duplicateUrlOrMatch: rec.link,
        reason: 'Duplicate URL',
        primaryRowIndex: primary.rowIndex,
        duplicateRowIndex: rec.rowIndex,
        confirmedRemoved: true,
      });
      continue;
    }

    if (titleKey && seenSourceTitle.has(srcTitleKey)) {
      const primary = seenSourceTitle.get(srcTitleKey)!;
      duplicateHeadlineCount++;
      pairs.push({
        id: `dup-hl-${rec.rowIndex}-${primary.rowIndex}`,
        articleTitle: rec.title,
        source: rec.source,
        originalUrl: primary.link,
        duplicateUrlOrMatch: `Matched headline: "${primary.title}"`,
        reason: 'Duplicate Source + Normalized Headline',
        primaryRowIndex: primary.rowIndex,
        duplicateRowIndex: rec.rowIndex,
        confirmedRemoved: true,
      });
      continue;
    }

    if (rec.id && seenId.has(rec.id)) {
      const primary = seenId.get(rec.id)!;
      duplicateIdCount++;
      pairs.push({
        id: `dup-id-${rec.rowIndex}-${primary.rowIndex}`,
        articleTitle: rec.title,
        source: rec.source,
        originalUrl: primary.link,
        duplicateUrlOrMatch: `Duplicate ID: ${rec.id}`,
        reason: 'Duplicate Article ID',
        primaryRowIndex: primary.rowIndex,
        duplicateRowIndex: rec.rowIndex,
        confirmedRemoved: true,
      });
      continue;
    }

    if (cleanUrl) seenUrl.set(cleanUrl, rec);
    if (titleKey) seenSourceTitle.set(srcTitleKey, rec);
    if (rec.id) seenId.set(rec.id, rec);
    deduplicatedRecords.push(rec);
  }

  return {
    totalChecked: records.length,
    duplicateUrlCount,
    duplicateHeadlineCount,
    duplicateIdCount,
    uniqueRetainedCount: deduplicatedRecords.length,
    manualReviewCount: 0,
    pairs,
    deduplicatedRecords,
  };
}
