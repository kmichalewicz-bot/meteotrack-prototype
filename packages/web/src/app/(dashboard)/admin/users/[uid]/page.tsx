import { UserDetailClient } from './user-detail-client';

export function generateStaticParams() {
  return [{ uid: 'placeholder' }];
}

export default function AdminUserDetailPage() {
  return <UserDetailClient />;
}
