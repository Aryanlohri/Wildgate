import { Suspense } from 'react';
import { CrimeSceneView } from '@/components/CrimeSceneView';

export const dynamic = 'force-dynamic';

export default function CrimeScenePage() {
  return (
    <Suspense fallback={<main className="wg-page"><div className="wg-loading">Taping off the crime scene…</div></main>}>
      <CrimeSceneView />
    </Suspense>
  );
}
