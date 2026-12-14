export interface WhatsAppIntegrationConfigStatus {
  connected: boolean;
  statusLabel: string;
  apiEndpointConfigured: boolean;
  accessTokenConfigured: boolean;
  phoneNumberIdConfigured: boolean;
  verifyTokenConfigured: boolean;
  apiEndpointMasked: string | null;
  phoneNumberIdMasked: string | null;
}

function maskValue(val: string | undefined): string | null {
  const trimmed = val?.trim();
  if (!trimmed) return null;
  if (trimmed.length <= 6) return '******';
  return `${trimmed.slice(0, 4)}...${trimmed.slice(-3)}`;
}

/**
 * Future WhatsApp Business API integration abstraction.
 * Secrets are never exposed to the client or stored in LocalStorage.
 * Delivery always uses the local simulator in this academic build.
 */
export function getWhatsAppIntegrationStatus(): WhatsAppIntegrationConfigStatus {
  const endpoint = process.env.WHATSAPP_BUSINESS_API_ENDPOINT;
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;

  return {
    connected: false,
    statusLabel: 'WhatsApp Business API: Not Connected (Local Simulator Active)',
    apiEndpointConfigured: Boolean(endpoint?.trim()),
    accessTokenConfigured: Boolean(token?.trim()),
    phoneNumberIdConfigured: Boolean(phoneId?.trim()),
    verifyTokenConfigured: Boolean(verifyToken?.trim()),
    apiEndpointMasked: maskValue(endpoint),
    phoneNumberIdMasked: maskValue(phoneId),
  };
}
