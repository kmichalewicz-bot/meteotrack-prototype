import ConversationDetailPage from './conversation-detail-client';

export function generateStaticParams() {
  return [{ conversationId: 'placeholder' }];
}

export default function Page() {
  return <ConversationDetailPage />;
}
