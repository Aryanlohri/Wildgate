import { Suspense } from 'react';
import { SpeedDuelView } from '@/components/SpeedDuelView';

export const dynamic = 'force-dynamic';

export default function SpeedDuelPage() {
  return (
    <Suspense fallback={<main className="wg-page"><div className="wg-loading">Calibrating twin satellites…</div></main>}>
      <SpeedDuelView />
    </Suspense>
  );
}
