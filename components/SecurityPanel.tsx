'use client';
import { useState, useEffect } from 'react';
import { Modal } from './Instruments';
type Device = { id: string; device: string; created: number; last: number; current: boolean };
export function SecurityPanel() {
  const [open, set] = useState(false);
  const [rows, devices] = useState<Device[]>([]);
  const [error, fail] = useState('');
  async function refresh() {
    try {
      const res = await fetch('/api/auth/sessions', { cache: 'no-store' });
      if (!res.ok) throw Error();
      devices(await res.json());
      fail('');
    } catch {
      fail('Could not read your sessions. Sign in again.');
    }
  }
  useEffect(() => {
    if (open) void refresh();
  }, [open]);
  async function revoke(id: string) {
    if (
      !confirm(id === 'disconnect' ? 'Disconnect GitHub and end all sessions?' : 'End the selected sessions?')
    )
      return;
    try {
      const r = await fetch('/api/auth/sessions?revoke=' + encodeURIComponent(id), { method: 'POST' });
      if (!r.ok) throw Error();
      if (['all', 'disconnect'].includes(id)) location.assign('/');
      else await refresh();
    } catch {
      fail('Could not complete this action. Please try again.');
    }
  }
  return (
    <>
      <button className="wg-btn wg-btn--sm" onClick={() => set(true)}>
        Account security
      </button>
      {open && (
        <Modal label="Account security" close={() => set(false)}>
          {error && <p role="alert">{error}</p>}
          {rows.map((d) => (
            <div className="obs-device" key={d.id}>
              <strong>
                {d.device} {d.current ? '· Current session' : ''}
              </strong>
              <p>
                Signed in {new Date(d.created).toLocaleString()}
                <br />
                Last active {new Date(d.last).toLocaleString()}
              </p>
              {!d.current && (
                <button className="wg-btn" onClick={() => revoke(d.id)}>
                  Revoke session
                </button>
              )}
            </div>
          ))}
          <button className="wg-btn" onClick={() => revoke('all')}>
            Sign out everywhere
          </button>{' '}
          <button className="wg-btn" onClick={() => revoke('disconnect')}>
            Disconnect GitHub
          </button>
        </Modal>
      )}
    </>
  );
}
