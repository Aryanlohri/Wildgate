import type { Instrumentation } from 'next';
export const onRequestError: Instrumentation.onRequestError = async () => {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { audit } = await import('./lib/policy');
    await audit('app-error');
  }
};
