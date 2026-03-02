import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import './Management.css';

const API_BASE = import.meta.env.VITE_API_BASE || '';

const INITIAL_COURIERS = [
  { id: 1, name: 'Sam Kelly', address: '123 New York', status: 'unavailable', photo: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=60' },
  { id: 2, name: 'Sean Paul', address: '123 New York', status: 'available', photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=60' },
  { id: 'label', type: 'label', text: 'Near-by couriers' },
  { id: 3, name: 'Bob Ross', address: 'Kings Park', status: 'available' },
  { id: 4, name: 'Maya Cruz', address: 'Midtown', status: 'available' },
  { id: 5, name: 'David Lin', address: 'Queens Blvd', status: 'unavailable' },
  { id: 6, name: 'Aisha Brown', address: 'SoHo', status: 'available' },
  { id: 7, name: 'Carlos Vega', address: 'Downtown', status: 'available' },
  { id: 8, name: 'Jin Park', address: 'Brooklyn', status: 'unavailable' },
  { id: 9, name: 'Leah Stone', address: 'Chelsea', status: 'available' },
  { id: 10, name: 'Omar Ali', address: 'Harlem', status: 'available' },
  { id: 11, name: 'Nina Patel', address: 'Astoria', status: 'unavailable' },
  { id: 12, name: 'Theo Grant', address: 'LIC', status: 'available' },
  { id: 13, name: 'Zara Khan', address: 'Tribeca', status: 'available' },
  { id: 14, name: 'Eli Johnson', address: 'Bronx', status: 'unavailable' },
  { id: 15, name: 'Fatima Noor', address: 'Upper East', status: 'available' },
  { id: 16, name: 'Ben Carter', address: 'Upper West', status: 'available' },
];

const STATS = [
  { label: 'Avg.Time of Delivery:', value: '22 mins' },
  { label: 'Pending deliveries:', value: '14' },
  { label: 'Available Couriers:', value: '6' },
  { label: 'Assigned Orders:', value: '31' },
];

export default function Management() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const menuRef = useRef(null);
  const scrollerRef = useRef(null);
  const modalRef = useRef(null);

  const [couriers, setCouriers] = useState(INITIAL_COURIERS);
  const [deliveries, setDeliveries] = useState([]);
  const [deliveriesLoading, setDeliveriesLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  // Driver assignment modal state
  const [assigningDeliveryId, setAssigningDeliveryId] = useState(null);
  const [availableDrivers, setAvailableDrivers] = useState([]);
  const [driversLoading, setDriversLoading] = useState(false);
  const [assignError, setAssignError] = useState(null);

  // Fetch real orders from backend on mount
  useEffect(() => {
    if (!user?.email) {
      setDeliveriesLoading(false);
      return;
    }

    const controller = new AbortController();

    fetch(
      `${API_BASE}/api/orders.php?email=${encodeURIComponent(user.email)}`,
      { signal: controller.signal }
    )
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (data.success && Array.isArray(data.orders)) {
          setDeliveries(
            data.orders.map((o) => ({
              id: o.order_id,
              courier: o.driver || 'Unassigned',
              pickUp: o.address,
              status: o.status,
              eta: o.eta || '',
            }))
          );
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.error('Failed to load orders:', err);
        }
      })
      .finally(() => setDeliveriesLoading(false));

    return () => controller.abort();
  }, [user]);

  // Close profile dropdown on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  // Convert vertical wheel to horizontal scroll on deliveries panel
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const handler = (e) => {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };

    el.addEventListener('wheel', handler, { passive: false });
    return () => el.removeEventListener('wheel', handler);
  }, []);

  // Fetch available drivers when modal opens
  useEffect(() => {
    if (!assigningDeliveryId) return;

    const controller = new AbortController();
    setDriversLoading(true);
    setAssignError(null);

    fetch(`${API_BASE}/api/drivers.php?status=available`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (data.success) {
          setAvailableDrivers(data.drivers || []);
        } else {
          throw new Error(data.error || 'Failed to load drivers');
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setAssignError('Failed to load available drivers.');
        }
      })
      .finally(() => setDriversLoading(false));

    return () => controller.abort();
  }, [assigningDeliveryId]);

  // Close modal on Escape key
  useEffect(() => {
    if (!assigningDeliveryId) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [assigningDeliveryId]);

  // Prevent body scroll while modal is open
  useEffect(() => {
    if (assigningDeliveryId) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [assigningDeliveryId]);

  const handleLogout = useCallback(() => {
    logout();
    navigate('/', { replace: true });
  }, [logout, navigate]);

  const removeCourier = useCallback((id) => {
    setCouriers((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const closeModal = useCallback(() => {
    setAssigningDeliveryId(null);
    setAvailableDrivers([]);
    setAssignError(null);
  }, []);

  const handleAssignDriver = useCallback(async (driverName) => {
    if (!assigningDeliveryId) return;

    setAssignError(null);

    try {
      const res = await fetch(`${API_BASE}/api/orders.php`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: assigningDeliveryId, driver: driverName }),
      });

      const data = await res.json();

      if (data.success) {
        setDeliveries((prev) =>
          prev.map((d) =>
            d.id === assigningDeliveryId ? { ...d, courier: driverName } : d
          )
        );
        closeModal();
      } else {
        setAssignError(data.error || 'Failed to assign driver.');
      }
    } catch {
      setAssignError('Network error. Please try again.');
    }
  }, [assigningDeliveryId, closeModal]);

  return (
    <div className="mgmt-layout">
      <Sidebar />

      <main className="mgmt-main">
        {/* Top bar */}
        <div className="mgmt-topbar">
          <div className="mgmt-topbar__profile" ref={menuRef}>
            <span className="mgmt-topbar__brand">Shallow Seek</span>
            <div
              className="mgmt-topbar__avatar"
              onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMenuOpen(!menuOpen); } }}
              tabIndex={0}
              role="button"
              aria-label="Open profile menu"
            >
              {user?.email?.charAt(0).toUpperCase() || 'U'}
            </div>
            <svg className="mgmt-topbar__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>

            {menuOpen && (
              <div className="mgmt-topbar__menu" role="menu">
                <div className="mgmt-topbar__menu-item" role="menuitem" onClick={() => { setMenuOpen(false); navigate('/login'); }}>
                  Change ID
                </div>
                <div className="mgmt-topbar__menu-item" role="menuitem" onClick={() => { setMenuOpen(false); handleLogout(); }}>
                  Logout
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Stat cards */}
        <section className="mgmt-stats" aria-label="Summary statistics">
          {STATS.map((s) => (
            <div className="mgmt-stat" key={s.label}>
              <div className="mgmt-stat__label">{s.label}</div>
              <div className="mgmt-stat__value">{s.value}</div>
            </div>
          ))}
        </section>

        {/* Two-panel grid */}
        <section className="mgmt-grid">
          {/* Couriers — vertical scroll */}
          <div className="mgmt-panel">
            <div className="mgmt-panel__header">
              <div className="mgmt-panel__title">Previous Couriers</div>
              <div className="mgmt-panel__hint">Scroll &uarr;</div>
            </div>

            <div className="mgmt-couriers-list">
              {couriers.map((c) =>
                c.type === 'label' ? (
                  <div className="mgmt-couriers-label" key={c.id}>{c.text}</div>
                ) : (
                  <div className="mgmt-courier-card" key={c.id}>
                    <div className="mgmt-courier__left">
                      <div className="mgmt-courier__photo">
                        {c.photo && <img alt="" src={c.photo} />}
                      </div>
                      <div className="mgmt-courier__info">
                        <div className="mgmt-courier__name-row">
                          <div className="mgmt-courier__name">{c.name}</div>
                          <span className={`mgmt-badge mgmt-badge--${c.status}`}>
                            {c.status === 'available' ? 'Available' : 'Unavailable'}
                          </span>
                        </div>
                        <div className="mgmt-courier__addr">{c.address}</div>
                      </div>
                    </div>
                    <button
                      className="mgmt-x-btn"
                      aria-label={`Remove ${c.name}`}
                      onClick={() => removeCourier(c.id)}
                    >
                      &#x2715;
                    </button>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Deliveries — horizontal scroll */}
          <div className="mgmt-panel">
            <div className="mgmt-panel__header">
              <div className="mgmt-panel__title">Pending Deliveries</div>
              <div className="mgmt-panel__hint">Swipe for more &rarr;</div>
            </div>

            <div className="mgmt-deliveries-scroller" ref={scrollerRef}>
              {deliveriesLoading ? (
                <div className="mgmt-modal__status">Loading deliveries…</div>
              ) : deliveries.length === 0 ? (
                <div className="mgmt-modal__status">No deliveries found.</div>
              ) : (
                deliveries.map((d) => (
                  <div className="mgmt-delivery-card" key={d.id}>
                    <div className="mgmt-del__id">{d.id}</div>
                    <div className="mgmt-del__courier">
                      Your Courier: {d.courier}
                    </div>

                    <button
                      type="button"
                      className="mgmt-assign-btn"
                      onClick={() => setAssigningDeliveryId(d.id)}
                    >
                      Find a new courier
                    </button>

                    <div className="mgmt-route">
                      <div className="mgmt-route__pin">&#x1F4CD;</div>
                      <div>
                        <div className="mgmt-route__label">Address:</div>
                        <div className="mgmt-route__addr">{d.pickUp}</div>
                      </div>
                    </div>

                    <div className="mgmt-del__meta">
                      <div className="mgmt-meta-item">
                        <div className="mgmt-meta-icon">&#x1F4CB;</div>
                        <div className="mgmt-meta-val">{d.status}</div>
                      </div>
                      {d.eta && (
                        <div className="mgmt-meta-item">
                          <div className="mgmt-meta-icon">&#x1F552;</div>
                          <div className="mgmt-meta-val">{d.eta}</div>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Driver assignment modal */}
      {assigningDeliveryId && (
        <div
          className="mgmt-modal-overlay"
          onClick={closeModal}
          role="presentation"
        >
          <div
            className="mgmt-modal"
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Select a driver"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mgmt-modal__header">
              <h3 className="mgmt-modal__title">
                Assign Driver — {assigningDeliveryId}
              </h3>
              <button
                type="button"
                className="mgmt-modal__close"
                onClick={closeModal}
                aria-label="Close"
              >
                &#x2715;
              </button>
            </div>

            <div className="mgmt-modal__body">
              {driversLoading ? (
                <div className="mgmt-modal__status">Loading drivers…</div>
              ) : availableDrivers.length === 0 && !assignError ? (
                <div className="mgmt-modal__status">No available drivers</div>
              ) : (
                availableDrivers.map((driver) => (
                  <button
                    type="button"
                    key={driver.id}
                    className="mgmt-modal__driver"
                    onClick={() => handleAssignDriver(driver.name)}
                  >
                    <div className="mgmt-modal__driver-photo">
                      {driver.name.charAt(0)}
                    </div>
                    <div className="mgmt-modal__driver-info">
                      <div className="mgmt-modal__driver-name">{driver.name}</div>
                      <div className="mgmt-modal__driver-addr">{driver.address}</div>
                    </div>
                    <span className="mgmt-badge mgmt-badge--available">Available</span>
                  </button>
                ))
              )}
            </div>

            {assignError && (
              <div className="mgmt-modal__error">{assignError}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
