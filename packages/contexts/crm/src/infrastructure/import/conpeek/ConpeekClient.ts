/**
 * Conpeek data client.
 *
 * Conpeek may not have a public API, so the primary ingestion path is CSV upload
 * from the Conpeek dashboard. If an API key is provided, we try a REST endpoint.
 */

// ---------------------------------------------------------------------------
// Raw data shapes parsed from CSV rows
// ---------------------------------------------------------------------------

export interface ConpeekCallRecord {
  id: string;
  phone: string;
  direction: 'inbound' | 'outbound';
  duration: number;       // seconds
  recordingUrl: string;
  timestamp: string;      // ISO 8601
  agentName?: string;
}

export interface ConpeekSmsRecord {
  id: string;
  phone: string;
  direction: 'inbound' | 'outbound';
  message: string;
  timestamp: string;
}

export interface ConpeekCampaignContact {
  id: string;
  phone: string;
  firstName?: string;
  lastName?: string;
  campaignName: string;
  tags?: string[];
}

// ---------------------------------------------------------------------------
// CSV parser
// ---------------------------------------------------------------------------

function parseLines(csv: string): string[][] {
  const lines = csv.trim().split('\n');
  return lines.map((l) => l.split(',').map((c) => c.trim().replace(/^"|"$/g, '')));
}

export function parseCallsCsv(csv: string): ConpeekCallRecord[] {
  const [header, ...rows] = parseLines(csv);
  const idx = (name: string) => header.indexOf(name);
  return rows
    .filter((r) => r.length >= 4)
    .map((r, i) => ({
      id: r[idx('id')] || `call_${i}`,
      phone: r[idx('phone')] || r[0] || '',
      direction: (r[idx('direction')] || 'outbound').toLowerCase() === 'inbound' ? 'inbound' as const : 'outbound' as const,
      duration: parseInt(r[idx('duration')] || '0', 10) || 0,
      recordingUrl: r[idx('recording_url')] || r[idx('recordingUrl')] || '',
      timestamp: r[idx('timestamp')] || r[idx('date')] || new Date().toISOString(),
      agentName: r[idx('agent')] || undefined,
    }));
}

export function parseSmsCsv(csv: string): ConpeekSmsRecord[] {
  const [header, ...rows] = parseLines(csv);
  const idx = (name: string) => header.indexOf(name);
  return rows
    .filter((r) => r.length >= 3)
    .map((r, i) => ({
      id: r[idx('id')] || `sms_${i}`,
      phone: r[idx('phone')] || r[0] || '',
      direction: (r[idx('direction')] || 'outbound').toLowerCase() === 'inbound' ? 'inbound' as const : 'outbound' as const,
      message: r[idx('message')] || r[idx('content')] || '',
      timestamp: r[idx('timestamp')] || r[idx('date')] || new Date().toISOString(),
    }));
}

export function parseCampaignCsv(csv: string): ConpeekCampaignContact[] {
  const [header, ...rows] = parseLines(csv);
  const idx = (name: string) => header.indexOf(name);
  return rows
    .filter((r) => r.length >= 2)
    .map((r, i) => ({
      id: r[idx('id')] || `camp_${i}`,
      phone: r[idx('phone')] || r[0] || '',
      firstName: r[idx('first_name')] || r[idx('firstName')] || undefined,
      lastName: r[idx('last_name')] || r[idx('lastName')] || undefined,
      campaignName: r[idx('campaign')] || r[idx('campaign_name')] || 'conpeek',
      tags: r[idx('tags')] ? r[idx('tags')].split(';') : undefined,
    }));
}
