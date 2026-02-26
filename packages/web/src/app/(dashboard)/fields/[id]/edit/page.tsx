import { EditFieldClient } from './edit-field-client';

export function generateStaticParams() {
  return [{ id: 'f1' }, { id: 'f2' }, { id: 'f3' }, { id: 'f4' }, { id: 'f5' }, { id: 'f6' }];
}

export default async function EditFieldPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditFieldClient id={id} />;
}
