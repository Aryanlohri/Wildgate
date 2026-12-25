'use client';

import { useEffect, useState } from 'react';

export function OrbitalLoader({
  label = 'Initializing telemetry',
  steps = [
    'Resolving target coordinates',
    'Sampling repository history',
    'Computing risk metrics',
  ],
}: {
  label?: string;
  steps?: string[];
}) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStepIdx((i) => Math.min(steps.length - 1, i + 1));
    }, 620);
    return () => clearInterval(id);
  }, [steps.length]);

  return (
    <div className="wg-orbital-loader" role="status" aria-live="polite">
      <div className="wg-orbital-ring" aria-hidden="true">
        <span className="wg-orbital-ring__sat" />
      </div>
      <div className="wg-orbital-loader__title">{label}</div>
      <div className="wg-orbital-loader__steps">
        {steps.map((s, i) => (
          <div
            key={s}
            className={`wg-orbital-step${i < stepIdx ? ' is-done' : i === stepIdx ? ' is-active' : ''}`}
          >
            <span className="wg-orbital-step__dot" />
            <span>{s}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
