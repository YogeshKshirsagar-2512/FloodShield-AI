import {
  RawDatasetRecord,
  RiskFactorBreakdown,
  SeverityLevel,
} from '@/types/event';
import { RiskThresholds, RiskWeights } from '@/types/settings';

export const DEFAULT_RISK_THRESHOLDS: RiskThresholds = {
  moderateMin: 25,
  highMin: 50,
  severeMin: 75,
};

export const DEFAULT_RISK_WEIGHTS: RiskWeights = {
  rainfallMax: 35,
  riverLevelMax: 35,
  severityHintMax: 20,
  populationContextMax: 10,
};

export interface RiskScoringResult {
  riskScore: number;
  severity: SeverityLevel;
  breakdown: RiskFactorBreakdown[];
  estimatedFromIncompleteData: boolean;
  missingFields: string[];
}

export function classifySeverity(
  score: number,
  thresholds: RiskThresholds = DEFAULT_RISK_THRESHOLDS
): SeverityLevel {
  if (score >= thresholds.severeMin) return 'Severe';
  if (score >= thresholds.highMin) return 'High';
  if (score >= thresholds.moderateMin) return 'Moderate';
  return 'Low';
}

export function calculateSimulatedRiskScore(
  record: RawDatasetRecord,
  thresholds: RiskThresholds = DEFAULT_RISK_THRESHOLDS,
  weights: RiskWeights = DEFAULT_RISK_WEIGHTS
): RiskScoringResult {
  const missingFields: string[] = [];
  const breakdown: RiskFactorBreakdown[] = [];

  if (record.rainfallMm === null) missingFields.push('Rainfall amount (mm)');
  if (record.riverLevelM === null) missingFields.push('River water level (m)');
  if (record.affectedPopulation === null) missingFields.push('Affected population');
  if (record.latitude === null || record.longitude === null) missingFields.push('Coordinates (Lat/Lon)');
  if (!record.floodSeverity?.trim()) missingFields.push('Reported severity');
  if (!record.sourceUrl?.trim()) missingFields.push('Source URL');

  // 1. Rainfall factor (0 - rainfallMax)
  let rainfallPoints = 0;
  let rainfallDetail = 'Not reported in dataset (0 points added; never fabricated)';
  if (record.rainfallMm !== null) {
    const mm = Math.max(0, record.rainfallMm);
    // Reference scale: >= 250 mm reaches full rainfall weight
    rainfallPoints = Math.round(Math.min(1, mm / 250) * weights.rainfallMax);
    rainfallDetail = `${mm} mm recorded (scaled against 250 mm simulated reference threshold)`;
  }
  breakdown.push({
    factor: 'Rainfall Intensity',
    points: rainfallPoints,
    maxPoints: weights.rainfallMax,
    detail: rainfallDetail,
    isMissing: record.rainfallMm === null,
  });

  // 2. River water level factor (0 - riverLevelMax)
  let riverPoints = 0;
  let riverDetail = 'Not reported in dataset (0 points added; never fabricated)';
  if (record.riverLevelM !== null) {
    const lvl = Math.max(0, record.riverLevelM);
    // Reference scale: >= 12 m reaches full river weight
    riverPoints = Math.round(Math.min(1, lvl / 12) * weights.riverLevelMax);
    riverDetail = `${lvl} m water level reported (scaled against 12 m simulated danger reference)`;
  }
  breakdown.push({
    factor: 'River Water Level',
    points: riverPoints,
    maxPoints: weights.riverLevelMax,
    detail: riverDetail,
    isMissing: record.riverLevelM === null,
  });

  // 3. Reported severity & description cues (0 - severityHintMax)
  const sevText = `${record.floodSeverity || ''} ${record.description || ''}`.toLowerCase();
  let sevPoints = Math.round(weights.severityHintMax * 0.25);
  let sevDetail = 'Baseline flood indicator from event record';

  if (/(severe|extreme|critical|catastrophic|red alert|breach|submerged|evacuation)/i.test(sevText)) {
    sevPoints = weights.severityHintMax;
    sevDetail = 'High-urgency flood indicators or severe tag in record text';
  } else if (/(high|major|flash flood|overflow|warning|inundat)/i.test(sevText)) {
    sevPoints = Math.round(weights.severityHintMax * 0.75);
    sevDetail = 'Elevated flood indicators (overflow / flash flood / warning)';
  } else if (/(moderate|rising|waterlogging|yellow|advisory)/i.test(sevText)) {
    sevPoints = Math.round(weights.severityHintMax * 0.5);
    sevDetail = 'Moderate flood indicators (rising water / waterlogging)';
  }

  breakdown.push({
    factor: 'Reported Severity & Context',
    points: sevPoints,
    maxPoints: weights.severityHintMax,
    detail: sevDetail,
    isMissing: !record.floodSeverity?.trim(),
  });

  // 4. Population exposure factor (0 - populationContextMax)
  let popPoints = 0;
  let popDetail = 'Affected population not provided (0 points added)';
  if (record.affectedPopulation !== null) {
    const pop = Math.max(0, record.affectedPopulation);
    if (pop >= 50000) {
      popPoints = weights.populationContextMax;
    } else if (pop >= 10000) {
      popPoints = Math.round(weights.populationContextMax * 0.7);
    } else if (pop >= 1000) {
      popPoints = Math.round(weights.populationContextMax * 0.4);
    } else if (pop > 0) {
      popPoints = Math.round(weights.populationContextMax * 0.2);
    }
    popDetail = `${pop.toLocaleString()} estimated exposed/affected in record`;
  }
  breakdown.push({
    factor: 'Population Exposure',
    points: popPoints,
    maxPoints: weights.populationContextMax,
    detail: popDetail,
    isMissing: record.affectedPopulation === null,
  });

  const rawTotal = rainfallPoints + riverPoints + sevPoints + popPoints;
  const riskScore = Math.max(0, Math.min(100, rawTotal));
  const estimatedFromIncompleteData =
    record.rainfallMm === null || record.riverLevelM === null;

  return {
    riskScore,
    severity: classifySeverity(riskScore, thresholds),
    breakdown,
    estimatedFromIncompleteData,
    missingFields,
  };
}
