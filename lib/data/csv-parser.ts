import Papa from 'papaparse';
import { DatasetColumnMapping, RawDatasetRecord } from '@/types/event';

export interface ParsedCSVResult {
  headers: string[];
  rows: Record<string, string>[];
  suggestedMapping: DatasetColumnMapping;
  errors: string[];
}

export const EMPTY_COLUMN_MAPPING: DatasetColumnMapping = {
  eventId: '',
  disasterType: '',
  country: '',
  state: '',
  district: '',
  location: '',
  latitude: '',
  longitude: '',
  eventDate: '',
  rainfallMm: '',
  riverLevelM: '',
  floodSeverity: '',
  description: '',
  affectedPopulation: '',
  sourceName: '',
  sourceUrl: '',
  sourceQuality: '',
  lastUpdated: '',
};

const FIELD_HEADER_CANDIDATES: Record<keyof DatasetColumnMapping, string[]> = {
  eventId: ['event_id', 'eventid', 'id', 'disno', 'disaster_id', 'record_id'],
  disasterType: ['disaster_type', 'disastertype', 'type', 'hazard', 'event_type', 'category', 'disaster_subtype'],
  country: ['country', 'nation'],
  state: ['state', 'province', 'region', 'admin1', 'state_name'],
  district: ['district', 'county', 'city', 'admin2', 'district_name'],
  location: ['location', 'place', 'area', 'town', 'basin', 'site'],
  latitude: ['latitude', 'lat', 'y'],
  longitude: ['longitude', 'lon', 'lng', 'long', 'x'],
  eventDate: ['event_date', 'date', 'start_date', 'timestamp', 'detected_at', 'year', 'start_year'],
  rainfallMm: ['rainfall', 'rainfall_mm', 'precipitation', 'rain_mm', 'rain'],
  riverLevelM: ['river_level', 'river_water_level', 'water_level', 'river_level_m', 'gauge_m', 'stage_m'],
  floodSeverity: ['severity', 'flood_severity', 'risk_level', 'alert_level', 'magnitude'],
  description: ['description', 'summary', 'details', 'notes', 'event_name', 'headline'],
  affectedPopulation: ['affected_population', 'total_affected', 'affected', 'population_affected', 'no_affected'],
  sourceName: ['source', 'source_name', 'agency', 'publisher'],
  sourceUrl: ['source_url', 'url', 'link', 'reference_url'],
  sourceQuality: ['confidence', 'source_quality', 'quality', 'reliability'],
  lastUpdated: ['last_updated', 'updated_at', 'modified_at'],
};

function normalizeHeader(h: string): string {
  return h
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function suggestColumnMapping(headers: string[]): DatasetColumnMapping {
  const mapping: DatasetColumnMapping = { ...EMPTY_COLUMN_MAPPING };
  const normalizedMap = new Map<string, string>();
  headers.forEach((h) => normalizedMap.set(normalizeHeader(h), h));

  (Object.keys(FIELD_HEADER_CANDIDATES) as (keyof DatasetColumnMapping)[]).forEach(
    (field) => {
      const candidates = FIELD_HEADER_CANDIDATES[field];
      // Exact normalized match first
      for (const cand of candidates) {
        if (normalizedMap.has(cand)) {
          mapping[field] = normalizedMap.get(cand)!;
          return;
        }
      }
      // Partial substring match fallback
      for (const header of headers) {
        const norm = normalizeHeader(header);
        if (candidates.some((cand) => norm.includes(cand) || cand.includes(norm))) {
          mapping[field] = header;
          return;
        }
      }
    }
  );

  return mapping;
}

export function parseCSVContent(csvText: string): ParsedCSVResult {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const headers = parsed.meta.fields || [];
  const rows = parsed.data || [];
  const errors = parsed.errors.map(
    (e) => `Row ${e.row ?? '?'}: ${e.message}`
  );

  return {
    headers,
    rows,
    suggestedMapping: suggestColumnMapping(headers),
    errors,
  };
}

function parseNullableNumber(value: string | undefined): number | null {
  if (!value) return null;
  const cleaned = value.replace(/,/g, '').replace(/[^\d.-]/g, '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function mapRowsToRawRecords(
  rows: Record<string, string>[],
  mapping: DatasetColumnMapping,
  defaultSourceName = 'Uploaded CSV Dataset'
): RawDatasetRecord[] {
  return rows.map((row, idx) => {
    const get = (field: keyof DatasetColumnMapping): string => {
      const col = mapping[field];
      return col ? (row[col] ?? '').toString().trim() : '';
    };

    return {
      eventId: get('eventId') || `CSV-SIM-${idx + 1}`,
      disasterType: get('disasterType'),
      country: get('country') || 'India',
      state: get('state'),
      district: get('district'),
      location: get('location'),
      latitude: parseNullableNumber(get('latitude')),
      longitude: parseNullableNumber(get('longitude')),
      eventDate: get('eventDate'),
      rainfallMm: parseNullableNumber(get('rainfallMm')),
      riverLevelM: parseNullableNumber(get('riverLevelM')),
      floodSeverity: get('floodSeverity'),
      description: get('description'),
      affectedPopulation: parseNullableNumber(get('affectedPopulation')),
      sourceName: get('sourceName') || defaultSourceName,
      sourceUrl: get('sourceUrl'),
      sourceQuality: get('sourceQuality') || 'CSV Upload (Unverified Demo)',
      lastUpdated: get('lastUpdated') || new Date().toISOString(),
    };
  });
}
