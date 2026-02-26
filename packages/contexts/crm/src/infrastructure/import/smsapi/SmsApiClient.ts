/**
 * SMSAPI REST client.
 *
 * Uses the SMSAPI.pl API to fetch sent/received SMS messages.
 * Docs: https://www.smsapi.pl/docs
 */

const BASE_URL = 'https://api.smsapi.pl';

export interface SmsApiMessage {
  id: string;
  content: string;
  phoneNumber: string; // normalized (no +)
  direction: 'sent' | 'received';
  date: string; // ISO 8601
  status: string;
}

export interface SmsApiListResponse {
  list: SmsApiMessage[];
  size: number;
  count: number;
}

export class SmsApiClient {
  constructor(private readonly token: string) {}

  private async get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
    const url = new URL(`${BASE_URL}${path}`);
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, v);
    }

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${this.token}` },
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`SMSAPI error ${res.status}: ${body.slice(0, 300)}`);
    }

    return res.json() as Promise<T>;
  }

  /**
   * List sent SMS messages.
   */
  async listSent(dateFrom?: string, dateTo?: string, offset = 0): Promise<SmsApiListResponse> {
    const params: Record<string, string> = { offset: offset.toString(), limit: '100' };
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;

    const raw = await this.get<{
      list: Array<{
        id: string;
        sms_count: number;
        content: string;
        number: string;
        date_sent: string;
        status: string;
      }>;
      size: number;
      count: number;
    }>('/sms.do', { ...params, format: 'json', details: '1' });

    return {
      list: (raw.list ?? []).map((m) => ({
        id: String(m.id),
        content: m.content || '',
        phoneNumber: m.number || '',
        direction: 'sent' as const,
        date: m.date_sent || new Date().toISOString(),
        status: m.status || '',
      })),
      size: raw.size ?? 0,
      count: raw.count ?? 0,
    };
  }

  /**
   * List received SMS messages (inbox).
   */
  async listReceived(dateFrom?: string, dateTo?: string, offset = 0): Promise<SmsApiListResponse> {
    const params: Record<string, string> = { offset: offset.toString(), limit: '100' };
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;

    const raw = await this.get<{
      list: Array<{
        id: string;
        content: string;
        phone_number: string;
        date_in: string;
        sms_date: string;
      }>;
      size: number;
      count: number;
    }>('/sms.do/received', params);

    return {
      list: (raw.list ?? []).map((m) => ({
        id: String(m.id),
        content: m.content || '',
        phoneNumber: m.phone_number || '',
        direction: 'received' as const,
        date: m.date_in || m.sms_date || new Date().toISOString(),
        status: 'delivered',
      })),
      size: raw.size ?? 0,
      count: raw.count ?? 0,
    };
  }
}
