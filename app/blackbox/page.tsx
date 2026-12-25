import { Suspense } from 'react';
import { BlackboxView } from '@/components/BlackboxView';

export const dynamic = 'force-dynamic';

export default function BlackboxPage() {
  return (
    <Suspense fallback={<main className="wg-page"><div className="wg-loading">Opening flight recorder…</div></main>}>
      <BlackboxView />
    </Suspense>
  );
}
