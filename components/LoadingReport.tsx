export function LoadingReport({ label }: { label: string }) {
  return (
    <main className="wg-page" aria-busy="true">
      <span className="obs-label" role="status">
        {label} · Retrieving public data
      </span>
      <div className="obs-skeleton">
        <section />
        <div />
        <div />
        <div />
        <div />
        <section />
      </div>
    </main>
  );
}
