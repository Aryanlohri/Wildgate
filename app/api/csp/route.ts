import { audit } from '@/lib/policy';
export function POST(req: Request) {
  if (req.headers.get('content-type')?.includes('csp-report')) audit('csp');
  return new Response(null, { status: 204 });
}
