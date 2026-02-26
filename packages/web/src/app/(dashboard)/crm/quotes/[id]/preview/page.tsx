import { QuotePreviewClient } from './quote-preview-client';

export function generateStaticParams() {
  return [{ id: 'placeholder' }];
}

export default async function QuotePreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <QuotePreviewClient id={id} />;
}
