import { headers } from 'next/headers';
import Script from 'next/script';
import { notFound } from 'next/navigation';
export default async function Verify() {
  if (!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || !process.env.TURNSTILE_SECRET_KEY) notFound();
  return (
    <main className="wg-page">
      <h1 className="wg-page__title">Verify this browser</h1>
      <p>Complete the check to continue to your dashboard.</p>
      <Script
        nonce={(await headers()).get('x-nonce') || undefined}
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
      />
      <form method="post" action="/api/verify">
        <div
          className="cf-turnstile"
          data-sitekey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
          data-action="vesper"
        />
        <button className="wg-btn">Continue</button>
      </form>
    </main>
  );
}
