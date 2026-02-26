import { FieldDetailClient } from './field-detail-client';

export function generateStaticParams() {
  return [{ id: 'f1' }, { id: 'f2' }, { id: 'f3' }, { id: 'f4' }, { id: 'f5' }, { id: 'f6' }];
}

export default async function FieldDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FieldDetailClient id={id} />;
}
