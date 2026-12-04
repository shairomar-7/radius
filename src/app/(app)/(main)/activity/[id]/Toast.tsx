"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";

type Tone = "ok" | "warn";
const Ctx = createContext<(msg: string, tone?: Tone) => void>(() => {});
export const useToast = () => useContext(Ctx);

/** Small confirmation banner shown above the action bar. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [t, setT] = useState<{ msg: string; tone: Tone; key: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((msg: string, tone: Tone = "ok") => {
    if (timer.current) clearTimeout(timer.current);
    setT({ msg, tone, key: Date.now() });
    timer.current = setTimeout(() => setT(null), 3500);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div className="toast-slot" aria-live="polite">
        {t && (
          <div key={t.key} className={`toast toast-${t.tone}`} role="status" data-testid="toast">
            {t.msg}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}
