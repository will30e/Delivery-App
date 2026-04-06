import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const EtaContext = createContext(null);

export function etaColor(seconds, orderStatus) {
  // IN_TRANSIT phase: black normally, flashing at <5min
  if (orderStatus === 'IN_TRANSIT') {
    return '#000000'; // black
  }

  // NEW phase: green, yellow, red
  if (seconds / 60 <= 10) return '#ef4444'; // red
  if (seconds / 60 <= 20) return '#eab308'; // yellow
  return '#22c55e';                          // green
}

export function etaDisplay(seconds) {
  const m = Math.floor(seconds / 60);
  const s = String(Math.floor(seconds % 60)).padStart(2, '0');
  return `${m}:${s}`;
}

export function etaIsFlashing(seconds, orderStatus) {
  return orderStatus === 'IN_TRANSIT' && seconds < 5 * 60;
}

// Returns remaining seconds for an order based on its status
// NEW: 30 min from eta_started_at
// IN_TRANSIT: 10 min from transit_started_at
export function etaSecondsForOrder(order, timerPhases) {
  const orderId = order?.order_id || order?.id;
  if (!orderId || !timerPhases) return null;

  const phases = timerPhases[orderId];
  if (!phases) return null;

  const orderStatus = (order?.status || '').toUpperCase();

  if (orderStatus === 'NEW') {
    const startedAt = phases.newStartedAt;
    if (!startedAt) return null;
    const elapsed = Math.floor(Date.now() / 1000) - startedAt;
    return Math.max(0, 30 * 60 - elapsed);
  } else if (orderStatus === 'IN_TRANSIT') {
    const startedAt = phases.inTransitStartedAt;
    if (!startedAt) return null;
    const elapsed = Math.floor(Date.now() / 1000) - startedAt;
    return Math.max(0, 10 * 60 - elapsed);
  }

  return null;
}

const SESSION_KEY = 'eta_timer_phases';

function loadTimerPhases() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) || '{}');
  } catch {
    return {};
  }
}

export function EtaProvider({ children }) {
  // timerPhases: { [orderId]: { newStartedAt: unix_ts, inTransitStartedAt: unix_ts } }
  const [timerPhases, setTimerPhases] = useState(loadTimerPhases);
  const [tick, setTick] = useState(0);

  // One interval for the whole app — drives re-renders so countdown ticks
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Call this when the user confirms "Your courier!!" for a NEW order
  const startEtaForOrder = useCallback((orderId) => {
    setTimerPhases((prev) => {
      const next = {
        ...prev,
        [orderId]: {
          ...prev[orderId],
          newStartedAt: Math.floor(Date.now() / 1000)
        }
      };
      try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  // Set timer for an order with a specific timestamp (used during initialization)
  const setEtaTimerForOrder = useCallback((orderId, timestamp) => {
    setTimerPhases((prev) => {
      const next = {
        ...prev,
        [orderId]: {
          ...prev[orderId],
          newStartedAt: timestamp
        }
      };
      try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  // Called when order transitions to IN_TRANSIT
  const startInTransitTimer = useCallback((orderId) => {
    setTimerPhases((prev) => {
      const next = {
        ...prev,
        [orderId]: {
          ...prev[orderId],
          inTransitStartedAt: Math.floor(Date.now() / 1000)
        }
      };
      try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ tick, timerPhases, startEtaForOrder, setEtaTimerForOrder, startInTransitTimer }),
    [tick, timerPhases, startEtaForOrder, setEtaTimerForOrder, startInTransitTimer]
  );
  return <EtaContext.Provider value={value}>{children}</EtaContext.Provider>;
}

export function useEta() {
  const ctx = useContext(EtaContext);
  if (!ctx) throw new Error('useEta must be used within an EtaProvider');
  return ctx;
}

// Auto-initialize timers for orders that have eta_started_at set (from new orders or refreshes)
export function useEtaInitialize(orders) {
  const { timerPhases, setEtaTimerForOrder } = useEta();

  useEffect(() => {
    if (!orders || orders.length === 0) return;

    orders.forEach(order => {
      const orderId = order?.order_id || order?.id;
      if (!orderId) return;

      const orderStatus = (order?.status || '').toUpperCase();
      const phases = timerPhases[orderId];

      // Initialize NEW phase if order is NEW and has eta_started_at
      if (orderStatus === 'NEW' && order.eta_started_at > 0 && !phases?.newStartedAt) {
        console.log(`[ETA] Initializing NEW timer for order ${orderId}`);
        setEtaTimerForOrder(orderId, order.eta_started_at);
      }

      // Initialize IN_TRANSIT phase if order is IN_TRANSIT (these don't have a database start time)
      if (orderStatus === 'IN_TRANSIT' && !phases?.inTransitStartedAt) {
        console.log(`[ETA] Initializing IN_TRANSIT timer for order ${orderId}`);
        // Don't have a database timestamp for when IN_TRANSIT started, use current time
        // In real scenario, you'd store this in the database when status changes
        try {
          const existing = JSON.parse(sessionStorage.getItem(SESSION_KEY) || '{}');
          existing[orderId] = existing[orderId] || {};
          existing[orderId].inTransitStartedAt = Math.floor(Date.now() / 1000);
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(existing));
        } catch {}
      }
    });
  }, [orders, timerPhases, setEtaTimerForOrder]);
}
