import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { requireAuth, mapDomainError, requireFarmPermission } from './helpers';
import { GoogleAuth } from 'google-auth-library';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface OcrRequest {
  farm_id: string;
  image_base64: string;
  filename: string;
  mime_type: string;
}

interface LineItem {
  product_name: string;
  quantity: number | null;
  unit: string | null;
  unit_price_net: number | null;
  value_net: number | null;
  vat_rate: string | null;
  value_gross: number | null;
  guessed_category: string;
}

interface ExtractedInvoice {
  invoice_number: string | null;
  invoice_date: string | null;
  supplier_name: string | null;
  supplier_nip: string | null;
  buyer_nip: string | null;
  total_net: number | null;
  total_vat: number | null;
  total_gross: number | null;
  payment_due_date: string | null;
  payment_method: string | null;
  bank_account: string | null;
  items: LineItem[];
}

interface OcrResponse {
  raw_text: string;
  confidence: number;
  extracted: ExtractedInvoice;
}

// ---------------------------------------------------------------------------
// Gemini 2.0 Flash via Vertex AI REST API
// ---------------------------------------------------------------------------

const GCP_PROJECT = 'meteotrack-master';
const GCP_REGION = 'europe-west1';
const GEMINI_MODEL = 'gemini-2.0-flash';

async function getAccessToken(): Promise<string> {
  const auth = new GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  });
  const client = await auth.getClient();
  const tokenResponse = await client.getAccessToken();
  if (!tokenResponse.token) {
    throw new Error('Failed to obtain access token for Vertex AI');
  }
  return tokenResponse.token;
}

const EXTRACTION_PROMPT = `Jestes ekspertem od polskich faktur VAT. Przeanalizuj dokladnie ten dokument (fakture) i wyodrebnij wszystkie dane.

Zwroc WYLACZNIE poprawny JSON (bez markdown, bez backtickow) w nastepujacym formacie:
{
  "invoice_number": "numer faktury lub null",
  "invoice_date": "data wystawienia w formacie YYYY-MM-DD lub null",
  "supplier_name": "nazwa sprzedawcy lub null",
  "supplier_nip": "NIP sprzedawcy (10 cyfr, bez kresek) lub null",
  "buyer_nip": "NIP nabywcy (10 cyfr, bez kresek) lub null",
  "total_net": 0.00,
  "total_vat": 0.00,
  "total_gross": 0.00,
  "payment_due_date": "termin platnosci YYYY-MM-DD lub null",
  "payment_method": "przelew/gotowka/karta lub null",
  "bank_account": "numer konta bankowego lub null",
  "items": [
    {
      "product_name": "nazwa produktu/uslugi",
      "quantity": 0.00,
      "unit": "jednostka (l, szt, kg, t, m3, opak, itp.)",
      "unit_price_net": 0.00,
      "value_net": 0.00,
      "vat_rate": "23%",
      "value_gross": 0.00,
      "guessed_category": "fuel|fertilizer|seed|pesticide|spare_parts|service|other"
    }
  ],
  "confidence": 0.95
}

Zasady kategoryzacji (guessed_category):
- "fuel": olej napedowy, diesel, ON, paliwo, benzyna, PB95, PB98, AdBlue, LPG
- "fertilizer": nawoz, polifoska, mocznik, saletra, fosforan, NPK, RSM, potas, wapno nawozowe
- "seed": nasiona, material siewny, kukurydza, pszenica, rzepak, jeczmien
- "pesticide": herbicyd, fungicyd, insektycyd, srodek ochrony roslin, Roundup, glifosat
- "spare_parts": filtr, olej silnikowy, smar, czesci zamienne, sruba, pasek, lozysko
- "service": usluga, naprawa, serwis, transport, badanie
- "other": wszystko co nie pasuje do powyzszych

Zasady:
- Kwoty numeryczne jako liczby (nie stringi), np. 1234.56 nie "1 234,56"
- Daty w formacie YYYY-MM-DD
- NIP bez kresek, 10 cyfr
- Jesli nie mozesz odczytac jakiegos pola, uzyj null
- confidence: Twoja ocena pewnosci ekstrakcji (0.0 do 1.0)
- Wyodrebnij WSZYSTKIE pozycje z faktury, nawet jesli sa nieczytelne — wtedy podaj najlepsza interpretacje`;

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

async function callGemini(
  base64Content: string,
  mimeType: string,
  token: string,
): Promise<{ extracted: ExtractedInvoice; confidence: number; rawResponse: string }> {
  const url = `https://${GCP_REGION}-aiplatform.googleapis.com/v1/projects/${GCP_PROJECT}/locations/${GCP_REGION}/publishers/google/models/${GEMINI_MODEL}:generateContent`;

  const body = {
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Content,
            },
          },
          {
            text: EXTRACTION_PROMPT,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 4096,
    },
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText}`);
  }

  const result = (await response.json()) as GeminiResponse;
  const rawResponse = result.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

  // Strip markdown code fences if present
  const jsonStr = rawResponse
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: ExtractedInvoice & { confidence?: number };
  try {
    parsed = JSON.parse(jsonStr);
  } catch {
    throw new Error(`Gemini returned invalid JSON: ${rawResponse.substring(0, 500)}`);
  }

  const confidence = typeof parsed.confidence === 'number' ? parsed.confidence : 0.5;

  const extracted: ExtractedInvoice = {
    invoice_number: parsed.invoice_number ?? null,
    invoice_date: parsed.invoice_date ?? null,
    supplier_name: parsed.supplier_name ?? null,
    supplier_nip: parsed.supplier_nip ?? null,
    buyer_nip: parsed.buyer_nip ?? null,
    total_net: typeof parsed.total_net === 'number' ? parsed.total_net : null,
    total_vat: typeof parsed.total_vat === 'number' ? parsed.total_vat : null,
    total_gross: typeof parsed.total_gross === 'number' ? parsed.total_gross : null,
    payment_due_date: parsed.payment_due_date ?? null,
    payment_method: parsed.payment_method ?? null,
    bank_account: parsed.bank_account ?? null,
    items: Array.isArray(parsed.items)
      ? parsed.items.map((item) => ({
          product_name: item.product_name ?? '',
          quantity: typeof item.quantity === 'number' ? item.quantity : null,
          unit: item.unit ?? null,
          unit_price_net: typeof item.unit_price_net === 'number' ? item.unit_price_net : null,
          value_net: typeof item.value_net === 'number' ? item.value_net : null,
          vat_rate: item.vat_rate ?? null,
          value_gross: typeof item.value_gross === 'number' ? item.value_gross : null,
          guessed_category: item.guessed_category ?? 'other',
        }))
      : [],
  };

  return { extracted, confidence, rawResponse };
}

// ---------------------------------------------------------------------------
// ocrInvoice — Cloud Function (Gemini 2.5 Flash)
// ---------------------------------------------------------------------------

export const ocrInvoice = onCall(
  { region: 'europe-west1', timeoutSeconds: 120, memory: '512MiB' },
  async (request: CallableRequest): Promise<OcrResponse> => {
    try {
      requireAuth(request);

      const data = request.data as OcrRequest;

      if (!data.farm_id || typeof data.farm_id !== 'string') {
        throw new Error('farm_id is required');
      }

      requireFarmPermission(request, data.farm_id, 'farm.inventory.create');

      if (!data.image_base64 || typeof data.image_base64 !== 'string') {
        throw new Error('image_base64 is required');
      }
      if (!data.mime_type || typeof data.mime_type !== 'string') {
        throw new Error('mime_type is required');
      }

      const allowedMimeTypes = ['image/jpeg', 'image/png', 'application/pdf'];
      if (!allowedMimeTypes.includes(data.mime_type)) {
        throw new Error(`Unsupported mime_type: ${data.mime_type}. Allowed: ${allowedMimeTypes.join(', ')}`);
      }

      // Strip data URL prefix if present
      const base64Content = data.image_base64.replace(/^data:[^;]+;base64,/, '');

      const token = await getAccessToken();
      const { extracted, confidence, rawResponse } = await callGemini(
        base64Content,
        data.mime_type,
        token,
      );

      return {
        raw_text: rawResponse,
        confidence: Math.round(confidence * 100) / 100,
        extracted,
      };
    } catch (err) {
      mapDomainError(err);
    }
  },
);
