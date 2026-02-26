/**
 * Lightweight HubSpot CRM API v3 client.
 *
 * Uses native fetch — no SDK dependency to keep Cloud Functions bundle small.
 * All list endpoints paginate with cursor-based pagination (after parameter).
 */

const BASE_URL = 'https://api.hubapi.com';

export interface HubSpotPaging {
  next?: { after: string };
}

export interface HubSpotListResponse<T> {
  results: T[];
  paging?: HubSpotPaging;
}

// ---------------------------------------------------------------------------
// Raw HubSpot entity shapes (only the fields we care about)
// ---------------------------------------------------------------------------

export interface HubSpotContactProperties {
  firstname?: string;
  lastname?: string;
  email?: string;
  phone?: string;
  jobtitle?: string;
  company?: string;
  hs_object_id: string;
  associatedcompanyid?: string;
}

export interface HubSpotContact {
  id: string;
  properties: HubSpotContactProperties;
}

export interface HubSpotCompanyProperties {
  name?: string;
  domain?: string;
  city?: string;
  zip?: string;
  address?: string;
  state?: string;
  hs_object_id: string;
}

export interface HubSpotCompany {
  id: string;
  properties: HubSpotCompanyProperties;
}

export interface HubSpotDealProperties {
  dealname?: string;
  amount?: string;
  dealstage?: string;
  closedate?: string;
  pipeline?: string;
  hs_object_id: string;
}

export interface HubSpotDeal {
  id: string;
  properties: HubSpotDealProperties;
  associations?: {
    companies?: { results: Array<{ id: string }> };
    contacts?: { results: Array<{ id: string }> };
  };
}

export interface HubSpotProductProperties {
  name?: string;
  price?: string;
  description?: string;
  hs_object_id: string;
}

export interface HubSpotProduct {
  id: string;
  properties: HubSpotProductProperties;
}

export interface HubSpotEngagementProperties {
  hs_engagement_type?: string;
  hs_body_preview?: string;
  hs_call_duration?: string;
  hs_call_direction?: string;
  hs_email_subject?: string;
  hs_timestamp?: string;
  hs_object_id: string;
}

export interface HubSpotEngagement {
  id: string;
  properties: HubSpotEngagementProperties;
  associations?: {
    contacts?: { results: Array<{ id: string }> };
    deals?: { results: Array<{ id: string }> };
  };
}

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

export class HubSpotClient {
  constructor(private readonly apiKey: string) {}

  private async get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
    const url = new URL(`${BASE_URL}${path}`);
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, v);
    }

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${this.apiKey}` },
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`HubSpot API error ${res.status}: ${body.slice(0, 300)}`);
    }

    return res.json() as Promise<T>;
  }

  async listContacts(after?: string): Promise<HubSpotListResponse<HubSpotContact>> {
    const params: Record<string, string> = {
      limit: '100',
      properties: 'firstname,lastname,email,phone,jobtitle,company,associatedcompanyid',
    };
    if (after) params.after = after;
    return this.get('/crm/v3/objects/contacts', params);
  }

  async listCompanies(after?: string): Promise<HubSpotListResponse<HubSpotCompany>> {
    const params: Record<string, string> = {
      limit: '100',
      properties: 'name,domain,city,zip,address,state',
    };
    if (after) params.after = after;
    return this.get('/crm/v3/objects/companies', params);
  }

  async listDeals(after?: string): Promise<HubSpotListResponse<HubSpotDeal>> {
    const params: Record<string, string> = {
      limit: '100',
      properties: 'dealname,amount,dealstage,closedate,pipeline',
      associations: 'companies,contacts',
    };
    if (after) params.after = after;
    return this.get('/crm/v3/objects/deals', params);
  }

  async listProducts(after?: string): Promise<HubSpotListResponse<HubSpotProduct>> {
    const params: Record<string, string> = {
      limit: '100',
      properties: 'name,price,description',
    };
    if (after) params.after = after;
    return this.get('/crm/v3/objects/products', params);
  }

  async listEngagements(after?: string): Promise<HubSpotListResponse<HubSpotEngagement>> {
    const params: Record<string, string> = {
      limit: '100',
      properties: 'hs_engagement_type,hs_body_preview,hs_call_duration,hs_call_direction,hs_email_subject,hs_timestamp',
      associations: 'contacts,deals',
    };
    if (after) params.after = after;
    return this.get('/crm/v3/objects/engagements', params);
  }
}
