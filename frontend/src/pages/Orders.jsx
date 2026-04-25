import { useState, useEffect, useCallback } from 'react';

import { useAuth } from '../context/AuthContext';
import { useEta, useEtaInitialize, etaColor, etaDisplay, etaSecondsForOrder, etaIsFlashing } from '../context/EtaContext';
import { API_BASE } from '../config';
import Sidebar from '../components/Sidebar';
import DashTopBar from '../components/DashTopBar';
import './Orders.css';

const STATUSES = ['New', 'In Transit', 'Delivered', 'Cancelled'];

export default function Orders () {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [driverFilter, setDriverFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [redoOrder, setRedoOrder] = useState(null);   // the order being redone
  const [redoStep, setRedoStep] = useState(0);         // 0=confirm 1=driver? 2=list 3=map 4=courier
  const [availableDrivers, setAvailableDrivers] = useState([]);

  const { timerPhases, startEtaForOrder, startInTransitTimer } = useEta();

  useEtaInitialize(orders);

  // Auto-start timer for NEW orders and handle timer expiration
  useEffect(() => {
    orders.forEach(order => {
      if (order.status === 'NEW' && order.order_id) {
        const phases = timerPhases[order.order_id];
        if (!phases?.newStartedAt) {
          startEtaForOrder(order.order_id);
        }

        // Check if NEW timer has expired and transition to IN_TRANSIT
        const remaining = etaSecondsForOrder(order, timerPhases);
        if (remaining <= 0 && phases?.newStartedAt) {
          console.log(`[ETA] Order ${order.order_id} NEW timer expired, transitioning to IN_TRANSIT`);
          updateOrderStatus(order.order_id, 'IN_TRANSIT');
          startInTransitTimer(order.order_id);
        }
      }

      // Check IN_TRANSIT timer expiration
      if (order.status === 'IN_TRANSIT' && order.order_id) {
        const phases = timerPhases[order.order_id];
        if (phases?.inTransitStartedAt) {
          const remaining = etaSecondsForOrder(order, timerPhases);
          if (remaining <= 0) {
            console.log(`[ETA] Order ${order.order_id} IN_TRANSIT timer expired, marking DELIVERED`);
            updateOrderStatus(order.order_id, 'DELIVERED');
          }
        }
      }
    });
  }, [orders, timerPhases, startEtaForOrder, startInTransitTimer]);

  const updateOrderStatus = useCallback(async (orderId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE}/api/orders.php`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: orderId,
          status: newStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        console.error('Failed to update order status:', data.error);
      }
    } catch (err) {
      console.error('Status update error:', err);
    }
  }, []);

  const fetchOrders = useCallback(async (status, driver, { background = false } = {}) => {
    if (!user?.email) {
      if (!background) setLoading(false);
      return;
    }
    if (!background) setLoading(true);
    try {
      const params = new URLSearchParams({ email: user.email });
      if (status) params.set('status', status);
      if (driver) params.set('driver', driver);

      const res = await fetch(`${API_BASE}/api/orders.php?${params}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.orders)) {
        setOrders(data.orders);
      } else if (!background) {
        setOrders([]);
      }
    } catch {
      if (!background) setOrders([]);
    } finally {
      if (!background) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchOrders(statusFilter, driverFilter);

    // Poll for order updates every 2 seconds (no loading flicker, keep stale on failure)
    const pollInterval = setInterval(() => {
      fetchOrders(statusFilter, driverFilter, { background: true });
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [fetchOrders, statusFilter, driverFilter]);

  useEffect(() => {
    const loadDrivers = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/drivers.php`);
        const data = await res.json();
        if (data.success && Array.isArray(data.drivers)) {
          setDrivers(data.drivers);
        }
      } catch { /* ignore */ }
    };
    loadDrivers();
  }, []);

  const handleExportCSV = async () => {
    try {
      const params = new URLSearchParams();
      if (user?.email) params.set('email', user.email);
      if (statusFilter) params.set('status', statusFilter);
      if (driverFilter) params.set('driver', driverFilter);

      const res = await fetch(`${API_BASE}/api/export_orders.php?${params}`);
      if (!res.ok) throw new Error(`Export failed: ${res.status}`);

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'order_history.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('[ExportCSV]', err);
    }
  };

  const filtered = orders.filter((order) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      order.order_id.toLowerCase().includes(term) ||
      order.address.toLowerCase().includes(term) ||
      order.driver.toLowerCase().includes(term) ||
      order.status.toLowerCase().includes(term) ||
      order.eta.toLowerCase().includes(term)
    );
  });

  return (
    <div className="orders-layout">
      <Sidebar />

      <main className="orders-main">
        <DashTopBar />

        {/* Search */}
        <div className="orders-search">
          <svg className="orders-search__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className="orders-search__input"
            placeholder="Search for ...."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Filters */}
        <div className="orders-filters">
          <select
            className="orders-filters__select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            className="orders-filters__select"
            value={driverFilter}
            onChange={(e) => setDriverFilter(e.target.value)}
          >
            <option value="">All Drivers</option>
            {drivers.map((d) => (
              <option key={d.id} value={d.name}>{d.name}</option>
            ))}
          </select>
          <button className="orders-export-btn" onClick={handleExportCSV}>Export CSV</button>
        </div>

        {/* Order History Table */}
        <div className="orders-content">
          <h1 className="orders-content__title">Order History</h1>

          <div className="orders-table-wrapper">
            <table className="orders-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Address</th>
                  <th>Driver</th>
                  <th>Status</th>
                  <th>ETA</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="orders-table__empty">
                      Loading orders…
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="orders-table__empty">
                      No deliveries with this status.
                    </td>
                  </tr>
                ) : (
                  filtered.map((order) => (
                    <tr key={order.order_id} onClick={() => { setRedoOrder(order); setRedoStep(0); }} style={{ cursor: 'pointer' }}>
                      <td className="orders-table__id">{order.order_id}</td>
                      <td>{order.address}</td>
                      <td>{order.driver}</td>
                      <td>{order.status}</td>
                      {(() => {
                        const secs = etaSecondsForOrder(order, timerPhases);
                        const isFlashing = etaIsFlashing(secs, order.status);
                        return (
                          <td style={secs !== null ? {
                            color: etaColor(secs, order.status),
                            fontWeight: 700,
                            animation: isFlashing ? 'eta-flash 0.5s infinite' : 'none'
                          } : {}}>
                            {secs !== null ? etaDisplay(secs) : order.eta}
                          </td>
                        );
                      })()}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        {redoOrder && (
          <div className="redo-overlay" onClick={() => setRedoOrder(null)}>
            <div className="redo-modal" onClick={(e) => e.stopPropagation()}>

              {/* Step 0 — Confirm redo */}
              {redoStep === 0 && (
                <div className="redo-modal__inner">
                  <p className="redo-modal__question">Are you sure you want to redo this order?</p>
                  <button className="redo-modal__btn redo-modal__btn--primary" onClick={() => setRedoStep(1)}>Yes</button>
                  <button className="redo-modal__btn redo-modal__btn--secondary" onClick={() => setRedoOrder(null)}>Go Back</button>
                </div>
              )}

              {/* Step 1 — Same or new driver */}
              {redoStep === 1 && (
                <div className="redo-modal__inner">
                  <p className="redo-modal__question">Find a new courier for package or use the same?</p>
                  <button className="redo-modal__btn redo-modal__btn--primary" onClick={() => setRedoStep(3)}>Same</button>
                  <button className="redo-modal__btn redo-modal__btn--secondary" onClick={() => {
                    setAvailableDrivers(drivers.length ? drivers.slice(0, 3) : [{ id: 1, name: 'Jacob Frey' }, { id: 2, name: 'Jacob Frey' }, { id: 3, name: 'Jacob Frey' }]);
                    setRedoStep(2);
                  }}>New Driver</button>
                </div>
              )}

              {/* Step 2 — Driver list */}
              {redoStep === 2 && (
                <div className="redo-modal__inner redo-modal__inner--list">
                  <div className="redo-driver-banner">
                    <span className="redo-driver-banner__dot" />
                    Found couriers in your area!
                  </div>
                  {availableDrivers.map((d) => (
                    <div key={d.id} className="redo-driver-card" onClick={() => setRedoStep(3)}>
                      <div className="redo-driver-card__avatar">{d.name?.[0] ?? '?'}</div>
                      <div className="redo-driver-card__info">
                        <span className="redo-driver-card__name">{d.name}</span>
                        <span className="redo-driver-card__status">Available</span>
                      </div>
                      <button className="redo-driver-card__dismiss" onClick={(e) => { e.stopPropagation(); setAvailableDrivers(prev => prev.filter(x => x.id !== d.id)); }}>✕</button>
                    </div>
                  ))}
                </div>
              )}

              {/* Step 3 — Map / locating */}
              {redoStep === 3 && (
                <div className="redo-modal__inner redo-modal__inner--map">
                  <div className="redo-map-placeholder">
                    <div className="redo-map-spinner" />
                    <span className="redo-map-label">Locating your courier…</span>
                    <button className="redo-modal__btn redo-modal__btn--primary" style={{ marginTop: '0.5rem' }} onClick={() => { startEtaForOrder(redoOrder.order_id); setRedoStep(4); }}>Continue</button>
                  </div>
                </div>
              )}

              {/* Step 4 — Courier confirmed */}
              {redoStep === 4 && (
                <div className="redo-modal__inner redo-modal__inner--courier">
                  <div className="redo-courier-header">
                    <span className="redo-courier-title">Your courier!!</span>
                    <div className="redo-courier-avatar">{redoOrder.driver?.[0] ?? '?'}</div>
                  </div>
                  <p className="redo-courier-eta">{redoOrder.driver} is arriving in {etaDisplay(etaSecondsForOrder(redoOrder, timerPhases) ?? 30 * 60)}</p>
                  <p className="redo-courier-sub">Start preparing to load your package for {redoOrder.driver} ......</p>
                  <button className="redo-courier-ok" onClick={() => setRedoOrder(null)}>OK</button>
                </div>
              )}

            </div>
          </div>
        )}
      </main>
    </div>
  );
}

