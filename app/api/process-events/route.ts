import { NextRequest, NextResponse } from 'next/server';
import {
  NormalizedFloodEvent,
  RawDatasetRecord,
  SourceOrigin,
} from '@/types/event';
import { RiskThresholds, RiskWeights } from '@/types/settings';
import { processRecordsPipeline } from '@/lib/data/normalizer';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const records = body?.records as RawDatasetRecord[] | undefined;
    const sourceOrigin =
      (body?.sourceOrigin as SourceOrigin) || 'Uploaded CSV Dataset';
    const isSynthetic = Boolean(body?.isSynthetic ?? true);
    const existingEvents = body?.existingEvents as
      | NormalizedFloodEvent[]
      | undefined;
    const thresholds = body?.thresholds as RiskThresholds | undefined;
    const weights = body?.weights as RiskWeights | undefined;

    if (!Array.isArray(records)) {
      return NextResponse.json(
        { error: 'Expected records array in request body.' },
        { status: 400 }
      );
    }

    const result = processRecordsPipeline(records, {
      sourceOrigin,
      isSynthetic,
      isVerifiedOperational: false,
      existingEvents,
      thresholds,
      weights,
    });

    return NextResponse.json({
      ...result,
      processedAt: new Date().toISOString(),
      simulationOnly: true,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to process dataset records';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
