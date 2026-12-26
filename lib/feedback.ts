import { redactSecrets } from './diffScan';
export function notify(message: string, undo?: () => void) {
  window.dispatchEvent(new CustomEvent('wg-notify', { detail: { message, undo } }));
}
export async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(redactSecrets(text).text);
    return true;
  } catch {
    notify('Clipboard unavailable. Check browser permissions.');
    return false;
  }
}
