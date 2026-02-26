import { CompanyDetailClient } from './company-detail-client';

export function generateStaticParams() {
  return [{ id: 'placeholder' }];
}

export default async function CompanyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CompanyDetailClient id={id} />;
}
