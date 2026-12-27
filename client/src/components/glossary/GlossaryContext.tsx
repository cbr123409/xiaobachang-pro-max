import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

interface GlossaryContextValue {
  isOpen: boolean;
  focusId: string | null;
  open: (termId?: string) => void;
  close: () => void;
}

const GlossaryContext = createContext<GlossaryContextValue | null>(null);

export const GlossaryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [focusId, setFocusId] = useState<string | null>(null);

  const open = useCallback((termId?: string) => {
    setFocusId(termId ?? null);
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  const value = useMemo<GlossaryContextValue>(
    () => ({ isOpen, focusId, open, close }),
    [isOpen, focusId, open, close],
  );

  return <GlossaryContext.Provider value={value}>{children}</GlossaryContext.Provider>;
};

export function useGlossary(): GlossaryContextValue {
  const ctx = useContext(GlossaryContext);
  if (!ctx) throw new Error('useGlossary 必须在 GlossaryProvider 内使用');
  return ctx;
}
