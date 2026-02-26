import { PlanDetailClient } from './plan-detail-client';

export function generateStaticParams() {
  return [{ planId: 'placeholder' }];
}

export default async function PoznanPlanDetailPage({ params }: { params: Promise<{ planId: string }> }) {
  const { planId } = await params;
  return <PlanDetailClient planId={planId} />;
}
