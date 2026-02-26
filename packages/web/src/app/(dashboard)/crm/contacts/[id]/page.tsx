import { ContactDetailClient } from './contact-detail-client';

export function generateStaticParams() {
  return [{ id: 'placeholder' }];
}

export default async function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ContactDetailClient id={id} />;
}
