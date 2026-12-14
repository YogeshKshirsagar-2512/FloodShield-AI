import {
  ClassifiedNewsRecord,
  ValidatedPrepRecord,
  ValidationCheckResult,
  ValidationStatus,
} from '@/types/data-prep';

function isValidHttpUrl(val: string): boolean {
  try {
    const u = new URL(val.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateShortlistedRecords(
  classifiedRecords: ClassifiedNewsRecord[],
  duplicateIds: Set<string> = new Set()
): ValidatedPrepRecord[] {
  // Validate all records that are Flood Related, Potentially Flood Related, or Needs Manual Review
  const candidates = classifiedRecords.filter(
    (c) =>
      c.classification === 'Flood Related' ||
      c.classification === 'Potentially Flood Related' ||
      c.classification === 'Needs Manual Review'
  );

  return candidates.map((item) => {
    const rec = item.record;
    const missingEssentialFields: string[] = [];

    const hasTitle = Boolean(rec.title.trim());
    if (!hasTitle) missingEssentialFields.push('title');

    const hasSource = Boolean(rec.source.trim());
    if (!hasSource) missingEssentialFields.push('source');

    const hasValidUrl = isValidHttpUrl(rec.link);
    if (!hasValidUrl) missingEssentialFields.push('source_url');

    const hasValidTime = Boolean(rec.published_time.trim() && rec.date.trim());
    if (!hasValidTime) missingEssentialFields.push('published_time');

    const hasLocation =
      Boolean(rec.location.trim()) && rec.location.trim() !== 'Unknown';
    if (!hasLocation) missingEssentialFields.push('location');

    const isConfirmedFlood = item.classification === 'Flood Related';
    const hasEvidence = item.evidence.length > 0;
    const isNotDuplicate = !duplicateIds.has(rec.id);

    const checks: ValidationCheckResult[] = [
      {
        check: 'Valid article title',
        passed: hasTitle,
        detail: hasTitle ? 'Present' : 'Title missing',
      },
      {
        check: 'Valid source',
        passed: hasSource,
        detail: hasSource ? rec.source : 'Source missing',
      },
      {
        check: 'Valid source URL',
        passed: hasValidUrl,
        detail: hasValidUrl ? 'Valid HTTP(S) URL' : 'Invalid or missing URL',
      },
      {
        check: 'Valid publication time',
        passed: hasValidTime,
        detail: hasValidTime ? rec.published_time : 'Invalid publication timestamp',
      },
      {
        check: 'Available location',
        passed: hasLocation,
        detail: hasLocation
          ? rec.location
          : 'Location is "Unknown" placeholder (not fabricated)',
      },
      {
        check: 'Flood classification confirmed',
        passed: isConfirmedFlood,
        detail: item.classification,
      },
      {
        check: 'Supporting evidence',
        passed: hasEvidence,
        detail: hasEvidence ? item.evidence.join('; ') : 'No supporting evidence',
      },
      {
        check: 'Unique event reference',
        passed: isNotDuplicate,
        detail: isNotDuplicate ? 'Unique article ID' : 'Duplicate ID detected',
      },
    ];

    let validationStatus: ValidationStatus;

    if (!hasTitle || !hasSource || !hasValidUrl || !hasValidTime || !isNotDuplicate) {
      validationStatus = 'Rejected';
    } else if (
      isConfirmedFlood &&
      hasLocation &&
      hasEvidence
    ) {
      validationStatus = 'Ready for AI';
    } else if (isConfirmedFlood && !hasLocation) {
      // Never auto-approve incomplete records without location
      validationStatus = 'Needs Review';
    } else {
      validationStatus = 'Needs Review';
    }

    return {
      id: item.id,
      classified: item,
      validationStatus,
      checks,
      missingEssentialFields,
    };
  });
}
