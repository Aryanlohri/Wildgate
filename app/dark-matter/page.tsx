import { Suspense } from 'react';
import { DarkMatterView } from '@/components/DarkMatterView';

export const dynamic = 'force-dynamic';

export default function DarkMatterPage() {
  return (
    <Suspense fallback={<main className="wg-page"><div className="wg-loading">Warming up probe…</div></main>}>
      <DarkMatterView />
    </Suspense>
  );
}
