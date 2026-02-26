'use client';

import { useState } from 'react';
import { pdf } from '@react-pdf/renderer';
import { QuotePdfDocument } from './QuotePdfDocument';
import type { QuotePdfData } from './QuotePdfDocument';

export function ReactPdfDownloadButton({ quote }: { quote: QuotePdfData }) {
  const [generating, setGenerating] = useState(false);

  async function handleDownload() {
    setGenerating(true);
    try {
      const blob = await pdf(<QuotePdfDocument quote={quote} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${quote.quoteNumber}-v${quote.version}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <button
      onClick={handleDownload}
      disabled={generating}
      className="px-4 py-2 bg-field-700 text-white rounded-lg text-sm font-body hover:bg-field-800 transition-colors disabled:opacity-50"
    >
      {generating ? 'Generowanie...' : 'PDF (nowy)'}
    </button>
  );
}
