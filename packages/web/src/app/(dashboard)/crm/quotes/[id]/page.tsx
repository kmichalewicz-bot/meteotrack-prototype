import { QuoteEditorClient } from './quote-editor-client';

export function generateStaticParams() {
  return [{ id: 'placeholder' }];
}

export default async function QuoteEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <QuoteEditorClient id={id} />;
}
