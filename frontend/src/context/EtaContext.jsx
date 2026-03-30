import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const EtaContext = createContext(null);

export function etaColor(seconds) {
  if (seconds / 60 <= 10) return '#ef4444'; // red
  if (seconds / 60 <= 20) return '#eab308'; // yellow
  return '#22c55e';                          // green
}

export function etaDisplay(seconds) {
  const m = Math.floor(seconds / 60);
  const s = String(Math.floor(seconds % 60)).padStart(2, '0');
  return `${m}:${s}`;
}

// Returns remaining seconds for an order only if startEtaForOrder was called for it.
// Returns null (no countdown) if the timer was never started for this order.
export function etaSecondsForOrder(order, timers) {
  const orderId = order?.order_id || order?.id;
  if (!orderId || !timers) return null;
  const startedAt = timers[orderId];
  if (!startedAt) return null;
  const elapsed = Math.floor(Date.now() / 1000) - startedAt;
  return Math.max(0, 30 * 60 - elapsed);
}

const SESSION_KEY = 'eta_timers';

function loadTimers() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) || '{}');
  } catch {
    return {};
  }
}

export function EtaProvider({ children }) {
  // timers: { [orderId]: unixTimestampSeconds } — persisted in sessionStorage
  const [timers, setTimers] = useState(loadTimers);
  const [tick, setTick] = useState(0);

  // One interval for the whole app — drives re-renders so countdown ticks
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Call this when the user confirms "Your courier!!" for an order
  const startEtaForOrder = useCallback((orderId) => {
    setTimers((prev) => {
      const next = { ...prev, [orderId]: Math.floor(Date.now() / 1000) };
      try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ tick, timers, startEtaForOrder }),
    [tick, timers, startEtaForOrder]
  );
  return <EtaContext.Provider value={value}>{children}</EtaContext.Provider>;
}

export function useEta() {
  const ctx = useContext(EtaContext);
  if (!ctx) throw new Error('useEta must be used within an EtaProvider');
  return ctx;
}
