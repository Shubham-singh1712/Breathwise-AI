import type { ActiveTab } from '@/components/Navigation';
import { HomePageController } from '@/components/app/HomePageController';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const validTabs: ActiveTab[] = [
    'overview',
    'air-quality',
    'solutions',
    'assistant',
    'action-plan',
    'indoor',
    'impact',
    'community',
    'profile',
  ];
  const initialTab = validTabs.includes(params.tab as ActiveTab)
    ? (params.tab as ActiveTab)
    : 'overview';

  return <HomePageController initialTab={initialTab} />;
}
