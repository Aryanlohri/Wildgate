'use client';

import { createContext, useContext, useEffect, useState } from 'react';

export type ToneMode = 'executive' | 'wit';

type ToneContextValue = {
  tone: ToneMode;
  setTone: (next: ToneMode) => void;
  toggleTone: () => void;
};

const ToneContext = createContext<ToneContextValue>({
  tone: 'wit',
  setTone: () => {},
  toggleTone: () => {},
});

export function ToneProvider({ children }: { children: React.ReactNode }) {
  const [tone, setToneState] = useState<ToneMode>('wit');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('wg:tone');
      if (saved === 'executive' || saved === 'wit') setToneState(saved);
    } catch {
      // Ignore
    }
  }, []);

  const setTone = (next: ToneMode) => {
    setToneState(next);
    try {
      localStorage.setItem('wg:tone', next);
    } catch {
      // Ignore
    }
  };

  const toggleTone = () => setTone(tone === 'wit' ? 'executive' : 'wit');

  return (
    <ToneContext.Provider value={{ tone, setTone, toggleTone }}>
      {children}
    </ToneContext.Provider>
  );
}

export function useTone() {
  return useContext(ToneContext);
}
