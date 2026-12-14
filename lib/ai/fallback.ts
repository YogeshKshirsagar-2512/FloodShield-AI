import { NormalizedFloodEvent } from '@/types/event';
import { AlertLanguage, AlertTranslation, GeneratedAlert } from '@/types/alert';
import { AlertFrequencyRules } from '@/types/settings';
import { computeNextSimulatedUpdate } from '@/lib/alerts/alert-frequency';

export function formatAlertMessageText(alert: Omit<GeneratedAlert, 'translations' | 'editedBody'>): string {
  const lines = [
    `SIMULATION ALERT – FLOOD RISK`,
    ``,
    `Title: ${alert.title}`,
    `Location: ${alert.affectedLocation}, ${alert.district}, ${alert.state}`,
    `Severity: ${alert.severity.toUpperCase()} (SIMULATED | Risk Score: ${alert.riskScore}/100)`,
    `Disaster Type: ${alert.disasterType}`,
    `Detected: ${new Date(alert.detectedAt).toLocaleString()}`,
    ``,
    `Situation (Simulated):`,
    alert.summary,
    ``,
    `Hydrological & Rainfall Indicators (From Input Data Only):`,
    `- Rainfall: ${alert.rainfallInfo}`,
    `- River Level: ${alert.riverLevelInfo}`,
    ...(alert.potentiallyAffectedAreas.length > 0
      ? [`- Potentially Affected Areas (Input Data): ${alert.potentiallyAffectedAreas.join(', ')}`]
      : []),
    ``,
    `General Precautions (Not Official Government Instructions):`,
    ...alert.precautionaryInstructions.map((p, i) => `${i + 1}. ${p}`),
    ``,
    `Activities to Avoid:`,
    ...alert.activitiesToAvoid.map((a) => `- ${a}`),
    ``,
    `Recommended Next Steps:`,
    ...alert.recommendedNextSteps.map((n) => `- ${n}`),
    ``,
    `Data Completeness Note: ${alert.missingInfoNotice}`,
    `Update Frequency: ${alert.nextUpdateIntervalLabel}`,
    `Next Simulated Update: ${new Date(alert.nextScheduledUpdateAt).toLocaleString()}`,
    `Sources: ${alert.sourceReferences.map((s) => (s.url ? `${s.name} (${s.url})` : s.name)).join('; ') || 'Demonstration dataset'}`,
    ``,
    `DISCLAIMER: This is a simulated academic alert and is NOT a real emergency warning.`,
  ];

  return lines.join('\n');
}

export function buildHindiTemplateTranslation(
  alert: Omit<GeneratedAlert, 'translations' | 'editedBody'>
): AlertTranslation {
  const sevMap: Record<string, string> = {
    Low: 'कम (LOW)',
    Moderate: 'मध्यम (MODERATE)',
    High: 'उच्च (HIGH)',
    Severe: 'गंभीर (SEVERE)',
  };

  const text = [
    `सिमुलेशन चेतावनी – बाढ़ जोखिम (SIMULATION ALERT)`,
    ``,
    `स्थान: ${alert.affectedLocation}, ${alert.district}, ${alert.state}`,
    `गंभीरता: ${sevMap[alert.severity] || alert.severity} (सिमुलेटेड | जोखिम स्कोर: ${alert.riskScore}/100)`,
    ``,
    `स्थिति (सिमुलेशन सारांश):`,
    `प्रदर्शन डेटासेट में ${alert.affectedLocation} क्षेत्र के लिए "${alert.disasterType}" से संबंधित सिमुलेटेड घटना दर्ज की गई है।`,
    `वर्षा विवरण: ${alert.rainfallInfo}`,
    `नदी जल स्तर: ${alert.riverLevelInfo}`,
    ``,
    `सामान्य सावधानियां (आधिकारिक सरकारी निर्देश नहीं):`,
    `1. जलभराव वाली सड़कों और पुलों से यात्रा करने से बचें।`,
    `2. नदी किनारों और निचले इलाकों से सुरक्षित दूरी बनाए रखें।`,
    `3. स्थानीय प्रशासन और आधिकारिक एजेंसियों की प्रमाणित सूचनाओं का पालन करें।`,
    `4. आवश्यक दवाइयां, टॉर्च और जरूरी सामग्री सुरक्षित रखें।`,
    ``,
    `अपडेट अंतराल: ${alert.nextUpdateIntervalLabel}`,
    `स्रोत: ${alert.sourceReferences.map((s) => s.name).join(', ') || 'प्रदर्शन डेटासेट'}`,
    ``,
    `अस्वीकरण: यह केवल एक शैक्षणिक सिमुलेशन चेतावनी है, वास्तविक आपातकालीन चेतावनी नहीं है।`,
  ].join('\n');

  return {
    text,
    isFallbackTranslation: true,
    note: 'Rule-based Hindi demonstration template (fallback; not an officially verified translation).',
  };
}

export function buildMarathiTemplateTranslation(
  alert: Omit<GeneratedAlert, 'translations' | 'editedBody'>
): AlertTranslation {
  const sevMap: Record<string, string> = {
    Low: 'कमी (LOW)',
    Moderate: 'मध्यम (MODERATE)',
    High: 'उच्च (HIGH)',
    Severe: 'गंभीर (SEVERE)',
  };

  const text = [
    `सिम्युलेशन इशारा – पूर धोका (SIMULATION ALERT)`,
    ``,
    `ठिकाण: ${alert.affectedLocation}, ${alert.district}, ${alert.state}`,
    `तीव्रता: ${sevMap[alert.severity] || alert.severity} (सिम्युलेटेड | जोखीम गुण: ${alert.riskScore}/100)`,
    ``,
    `परिस्थिती (सिम्युलेशन सारांश):`,
    `प्रात्यक्षिक डेटासेटमध्ये ${alert.affectedLocation} परिसरासाठी "${alert.disasterType}" संबंधित सिम्युलेटेड नोंद आढळली आहे.`,
    `पर्जन्यमान माहिती: ${alert.rainfallInfo}`,
    `नदी पाणी पातळी: ${alert.riverLevelInfo}`,
    ``,
    `सामान्य दक्षता सूचना (अधिकृत सरकारी आदेश नाहीत):`,
    `1. पाणी साचलेल्या रस्त्यांवरून किंवा पुलांवरून प्रवास करणे टाळा.`,
    `2. नदीकाठच्या आणि सखल भागांपासून सुरक्षित अंतर ठेवा.`,
    `3. स्थानिक प्रशासन व अधिकृत यंत्रणांच्या प्रमाणित सूचनांचे पालन करा.`,
    `4. अत्यावश्यक औषधे व महत्त्वाची कागदपत्रे सुरक्षित ठेवा.`,
    ``,
    `पुढील अपडेट कालावधी: ${alert.nextUpdateIntervalLabel}`,
    `स्रोत: ${alert.sourceReferences.map((s) => s.name).join(', ') || 'प्रात्यक्षिक डेटासेट'}`,
    ``,
    `अस्वीकरण: हा केवळ शैक्षणिक सिम्युलेशन संदेश आहे; ही खरी आपत्कालीन सूचना नाही.`,
  ].join('\n');

  return {
    text,
    isFallbackTranslation: true,
    note: 'Rule-based Marathi demonstration template (fallback; not an officially verified translation).',
  };
}

export function generateFallbackAlert(
  event: NormalizedFloodEvent,
  language: AlertLanguage = 'en',
  frequencyRules?: AlertFrequencyRules
): GeneratedAlert {
  const now = new Date();
  const nextSchedule = computeNextSimulatedUpdate(event.severity, frequencyRules, now);

  const rainfallInfo =
    event.rainfallMm !== null
      ? `${event.rainfallMm} mm (from input record)`
      : 'Not reported in source record (unavailable)';

  const riverLevelInfo =
    event.riverLevelM !== null
      ? `${event.riverLevelM} m (from input record)`
      : 'Not reported in source record (unavailable)';

  const missingInfoNotice =
    event.missingFields.length > 0
      ? `Incomplete input data: Missing ${event.missingFields.join(', ')}. Risk score is estimated using available fields only.`
      : 'All primary simulation fields (location, rainfall, river level, source) were supplied in the input record.';

  const precautionsBySeverity: Record<string, string[]> = {
    Severe: [
      'Avoid travelling through flooded roads, underpasses, or submerged bridges.',
      'Move away from riverbanks and low-lying floodplains if water levels are rising.',
      'Monitor verified updates from local district disaster authorities rather than unverified forwards.',
      'Keep essential medicines, drinking water, flashlights, and important documents in a waterproof kit.',
    ],
    High: [
      'Avoid low-lying roads, culverts, and riverbanks during heavy runoff.',
      'Prepare household essentials, charged power banks, and necessary medications.',
      'Follow verified advisories issued by local municipal or disaster authorities.',
      'Check drainage clearances around residential entryways if safe to do so.',
    ],
    Moderate: [
      'Exercise caution near waterlogged streets and urban drainage channels.',
      'Monitor local weather and water-level bulletins from official agencies.',
      'Keep emergency contacts and basic supplies organized as a precaution.',
    ],
    Low: [
      'Stay informed through routine local weather updates.',
      'Avoid unnecessary entry into swollen streams or poorly drained underpasses.',
      'Review family preparedness checklists as a general precaution.',
    ],
  };

  const baseAlert: Omit<GeneratedAlert, 'translations' | 'editedBody'> = {
    id: `ALT-SIM-${Date.now().toString(36).toUpperCase()}`,
    eventId: event.eventId,
    title: `SIMULATED ${event.severity.toUpperCase()} FLOOD RISK ALERT – ${event.location}`,
    disasterType: event.disasterType,
    affectedLocation: event.location,
    state: event.state,
    district: event.district,
    detectedAt: event.detectedAt,
    severity: event.severity,
    riskScore: event.riskScore,
    summary: `Based on the demonstration record (${event.eventId}), a simulated ${event.disasterType.toLowerCase()} scenario is flagged for ${event.location} (${event.district}, ${event.state}). ${event.description} Note: This is a simulated analysis and does not constitute operational confirmation.`,
    rainfallInfo,
    riverLevelInfo,
    potentiallyAffectedAreas:
      event.potentiallyAffectedAreas.length > 0
        ? event.potentiallyAffectedAreas
        : [`${event.location} (input location)`],
    precautionaryInstructions: precautionsBySeverity[event.severity] || precautionsBySeverity.Moderate,
    activitiesToAvoid: [
      'Do not walk or drive through moving floodwater or submerged roadways.',
      'Avoid standing near unstable embankments or overflowing river channels.',
      'Do not rely on unverified social-media rumors; await verified local authority notices.',
    ],
    recommendedNextSteps: [
      'Verify field conditions using official NDMA, CWC, IMD, or State Disaster Authority channels.',
      'Review household readiness and keep essential items accessible.',
      'Re-check simulated monitoring feed at the next scheduled interval.',
    ],
    sourceReferences: [
      {
        name: event.sourceName || 'Demonstration Dataset',
        url: event.sourceUrl || '',
      },
    ],
    missingInfoNotice,
    lastUpdated: now.toISOString(),
    nextUpdateIntervalLabel: nextSchedule.intervalLabel,
    nextScheduledUpdateAt: nextSchedule.nextScheduledUpdateAt,
    generatedBy: 'fallback',
    modelName: 'Rule-Based Demo Fallback Engine',
    language,
    status: 'Ready (Simulated)',
    createdAt: now.toISOString(),
  };

  const enText = formatAlertMessageText(baseAlert);
  const hiTrans = buildHindiTemplateTranslation(baseAlert);
  const mrTrans = buildMarathiTemplateTranslation(baseAlert);

  const translations: Record<AlertLanguage, AlertTranslation> = {
    en: {
      text: enText,
      isFallbackTranslation: false,
      note: 'Generated in English using the deterministic rule-based demonstration template.',
    },
    hi: hiTrans,
    mr: mrTrans,
  };

  return {
    ...baseAlert,
    translations,
    editedBody: translations[language].text,
  };
}
