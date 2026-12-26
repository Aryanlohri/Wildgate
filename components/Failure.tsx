import Link from 'next/link';
import { messages } from '@/lib/errors';
import { Moon } from './Moon';
export function Failure({ code, retry }: { code: number; retry?: () => void }) {
  const [title, detail] = messages[code] || messages[500];
  return (
    <main className={'obs-failure error-' + code}>
      <div className="obs-code" aria-label={String(code)}>
        {code !== 429 && <span>{String(code)[0]}</span>}
        <div>
          <Moon variant="full" interactive />
          <i />
        </div>
        {code !== 429 && <span>{String(code)[2]}</span>}
      </div>
      <div className="obs-label">Error {code} · Vesper</div>
      <h1>{title}</h1>
      <p>{detail}</p>
      <div className="obs-recover">
        {retry && (
          <button className="wg-btn" onClick={retry}>
            Try again
          </button>
        )}
        <Link prefetch={false} className="wg-btn wg-btn--primary" href={code === 401 ? '/login' : '/'}>
          {code === 401 ? 'Sign in' : 'Return home'}
        </Link>
        <Link prefetch={false} className="wg-btn" href="/dashboard">
          Dashboard
        </Link>
      </div>
    </main>
  );
}
