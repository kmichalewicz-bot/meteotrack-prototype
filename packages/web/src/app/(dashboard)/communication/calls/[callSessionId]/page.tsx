import CallSessionDetailPage from './call-detail-client';

export function generateStaticParams() {
  return [{ callSessionId: 'placeholder' }];
}

export default function Page() {
  return <CallSessionDetailPage />;
}
