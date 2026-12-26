export const messages: Record<number, [string, string]> = {
  400: ['Invalid coordinates', 'Check the address or input and try again.'],
  401: ['Identity required', 'Sign in to continue to this instrument.'],
  403: ['Restricted orbit', 'This request is outside the permitted area.'],
  404: ['Lost in orbit', 'We couldn’t find this page. Check the address or return to the observatory.'],
  429: ['Observatory overloaded', 'Please wait a minute before trying again.'],
  500: ['Signal interrupted', 'The observatory encountered a problem. Try again in a moment.'],
  502: ['Upstream signal lost', 'An external service didn’t respond as expected.'],
  503: ['Temporary eclipse', 'This instrument is temporarily unavailable. Local tools are still open.'],
  504: ['Transmission timeout', 'The connection took too long. Try again shortly.'],
};
