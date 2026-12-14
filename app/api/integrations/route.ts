import { NextResponse } from 'next/server';
import { getGroqConfig } from '@/lib/ai/groq';
import { getN8nIntegrationStatus } from '@/lib/integrations/n8n';
import { getWhatsAppIntegrationStatus } from '@/lib/integrations/whatsapp';

export async function GET() {
  const groq = getGroqConfig();
  const n8n = getN8nIntegrationStatus();
  const whatsapp = getWhatsAppIntegrationStatus();

  return NextResponse.json({
    groq: {
      configured: Boolean(groq),
      model: groq?.model || process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      modeLabel: groq ? 'Groq LLM' : 'Rule-Based Demo Fallback',
    },
    n8n,
    whatsapp,
    checkedAt: new Date().toISOString(),
  });
}
