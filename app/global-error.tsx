'use client';
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          background: '#070606',
          color: '#f1e1ca',
          fontFamily: 'Georgia',
          textAlign: 'center',
          padding: '22vh 5vw',
        }}
      >
        <small>VESPER · 500</small>
        <h1>Signal interrupted</h1>
        <button onClick={retry}>Try again</button>{' '}
        <a style={{ color: 'inherit' }} href="/">
          Return home
        </a>
      </body>
    </html>
  );
}
