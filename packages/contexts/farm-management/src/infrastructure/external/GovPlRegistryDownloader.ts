/**
 * GovPlRegistryDownloader
 *
 * Downloads XLS/XLSX product registry files from Polish government websites
 * (MRiRW - Ministry of Agriculture and Rural Development).
 *
 * Registries:
 *  - Fertilizers (nawozy)
 *  - SWUR (srodki wspomagajace uprawe roslin)
 *  - PPP / SOR (srodki ochrony roslin)
 *
 * Strategy: fetch the HTML landing page, extract the first .xlsx download
 * link, then download the binary file.  Returns the Buffer together with
 * a SHA-256 content hash so callers can detect changes without re-parsing.
 */

import { createHash } from 'node:crypto';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type RegistryId = 'mrirw-fertilizers' | 'mrirw-swur' | 'mrirw-ppp';

export interface RegistryConfig {
  id: RegistryId;
  name: string;
  category: 'FERTILIZER' | 'PPP';
  /** Gov.pl page that hosts download links. */
  pageUrl: string;
  /** Regex pattern to match the download link href on the page. */
  linkPattern: RegExp;
}

export interface DownloadResult {
  buffer: Buffer;
  hash: string;
  fileSize: number;
  downloadedAt: string;
  sourceUrl: string;
}

// ---------------------------------------------------------------------------
// Registry definitions
// ---------------------------------------------------------------------------

export const REGISTRY_CONFIGS: Record<RegistryId, RegistryConfig> = {
  'mrirw-fertilizers': {
    id: 'mrirw-fertilizers',
    name: 'MRiRW - Wykaz nawozow',
    category: 'FERTILIZER',
    pageUrl:
      'https://www.gov.pl/web/rolnictwo/wykaz-nawozow-i-srodkow-wspomagajacych-uprawe-roslin',
    linkPattern: /Rejestr_NAWOZY[^"']*\.xlsx/i,
  },
  'mrirw-swur': {
    id: 'mrirw-swur',
    name: 'MRiRW - Wykaz SWUR',
    category: 'FERTILIZER',
    pageUrl:
      'https://www.gov.pl/web/rolnictwo/wykaz-nawozow-i-srodkow-wspomagajacych-uprawe-roslin',
    linkPattern: /Rejestr_SWUR[^"']*\.xlsx/i,
  },
  'mrirw-ppp': {
    id: 'mrirw-ppp',
    name: 'MRiRW - Rejestr SOR',
    category: 'PPP',
    pageUrl:
      'https://www.gov.pl/web/rolnictwo/rejestr-rodkow-ochrony-roslin',
    linkPattern: /rejestr_sor[^"']*\.xlsx/i,
  },
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2_000;
const DOWNLOAD_TIMEOUT_MS = 120_000; // 2 minutes per file
const PAGE_FETCH_TIMEOUT_MS = 30_000;

const USER_AGENT =
  'MeteotrackSync/1.0 (+https://meteotrack.pl; product-db-sync)';

// ---------------------------------------------------------------------------
// Downloader
// ---------------------------------------------------------------------------

export class GovPlRegistryDownloader {
  // -------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------

  /**
   * Download the XLSX file for a given registry.
   *
   * 1. Fetches the gov.pl HTML page.
   * 2. Extracts the download link matching the registry pattern.
   * 3. Downloads the binary XLSX file with retries.
   * 4. Returns the Buffer, SHA-256 hash, size, and timestamp.
   */
  async download(registry: RegistryConfig): Promise<DownloadResult> {
    const downloadUrl = await this.resolveDownloadUrl(registry);
    const buffer = await this.downloadWithRetry(downloadUrl, MAX_RETRIES);

    return {
      buffer,
      hash: this.computeHash(buffer),
      fileSize: buffer.length,
      downloadedAt: new Date().toISOString(),
      sourceUrl: downloadUrl,
    };
  }

  // -------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------

  /**
   * Fetch the HTML page and extract the first matching download URL.
   */
  private async resolveDownloadUrl(registry: RegistryConfig): Promise<string> {
    const response = await fetch(registry.pageUrl, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(PAGE_FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(
        `Failed to fetch registry page ${registry.pageUrl}: HTTP ${response.status}`,
      );
    }

    const html = await response.text();

    // Extract all href attributes
    const hrefRegex = /href="([^"]+)"/g;
    let match: RegExpExecArray | null;
    const hrefs: string[] = [];

    while ((match = hrefRegex.exec(html)) !== null) {
      hrefs.push(match[1]);
    }

    // Find the first href matching the registry's link pattern
    const downloadHref = hrefs.find((href) => registry.linkPattern.test(href));

    if (!downloadHref) {
      throw new Error(
        `No XLSX download link found on ${registry.pageUrl} matching pattern ${registry.linkPattern}. ` +
          `Found ${hrefs.length} hrefs total.`,
      );
    }

    // Normalize to absolute URL
    if (downloadHref.startsWith('http')) {
      return downloadHref;
    }

    // Relative URL - resolve against gov.pl base
    const base = new URL(registry.pageUrl);
    return new URL(downloadHref, base.origin).toString();
  }

  /**
   * Download a binary file with exponential-backoff retries.
   */
  private async downloadWithRetry(
    url: string,
    retriesLeft: number,
  ): Promise<Buffer> {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} downloading ${url}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (buffer.length === 0) {
        throw new Error(`Downloaded empty file from ${url}`);
      }

      return buffer;
    } catch (err) {
      if (retriesLeft <= 0) {
        throw new Error(
          `Failed to download ${url} after ${MAX_RETRIES} retries: ${(err as Error).message}`,
        );
      }

      const delayMs = RETRY_DELAY_MS * (MAX_RETRIES - retriesLeft + 1);
      await this.sleep(delayMs);

      return this.downloadWithRetry(url, retriesLeft - 1);
    }
  }

  /**
   * Compute SHA-256 hex digest of a Buffer.
   */
  private computeHash(buffer: Buffer): string {
    return createHash('sha256').update(buffer).digest('hex');
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
