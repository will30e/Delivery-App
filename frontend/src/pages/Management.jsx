import { useState, useRef, useEffect, useCallback, useMemo, memo } from 'react';

import { useAuth } from '../context/AuthContext';
import { useEta, useEtaInitialize, etaColor, etaDisplay, etaSecondsForOrder, etaIsFlashing } from '../context/EtaContext';
import { API_BASE } from '../config';
import Sidebar from '../components/Sidebar';
import DashTopBar from '../components/DashTopBar';
import './Management.css';

function normalizeDriverStatus (status) {
  const value = String(status || '').trim().toLowerCase();

  if (value === 'available') return 'available';
  if (value === 'busy') return 'busy';
  if (value === 'offline') return 'offline';
  if (value === 'unavailable') return 'offline';

  return value || 'offline';
}

function prettyDriverStatus (status) {
  const value = normalizeDriverStatus(status);

  switch (value) {
    case 'available':
      return 'Available';
    case 'busy':
      return 'Busy';
    case 'offline':
      return 'Offline';
    default:
      return value || 'Unknown';
  }
}

function prettyOrderStatus (status) {
  switch (String(status || '').toUpperCase()) {
    case 'NEW':
      return 'NEW';
    case 'IN_QUEUE':
      return 'IN_QUEUE';
    case 'IN_TRANSIT':
      return 'IN_TRANSIT';
    case 'DELIVERED':
      return 'DELIVERED';
    default:
      return status || '';
  }
}

function getInitial (name) {
  return String(name || '?').trim().charAt(0).toUpperCase() || '?';
}

const DeliveryCard = memo(function DeliveryCard({ id, courier, pickUp, status, eta, etaSeconds, onAssign }) {
  const isFlashing = etaIsFlashing(etaSeconds, status);
  return (
    <div className="mgmt-delivery-card">
      <div className="mgmt-del__id">{id}</div>
      <div className="mgmt-del__courier">Your Courier: {courier}</div>
      <button type="button" className="mgmt-assign-btn" onClick={() => onAssign(id)}>
        Find a new courier
      </button>
      <div className="mgmt-route">
        <div className="mgmt-route__pin">&#x1F4CD;</div>
        <div>
          <div className="mgmt-route__label">Address:</div>
          <div className="mgmt-route__addr">{pickUp}</div>
        </div>
      </div>
      <div className="mgmt-del__meta">
        <div className="mgmt-meta-item">
          <div className="mgmt-meta-icon">&#x1F4CB;</div>
          <div className="mgmt-meta-val">{prettyOrderStatus(status)}</div>
        </div>
        {(eta || etaSeconds !== null) && (
          <div className="mgmt-meta-item">
            <div className="mgmt-meta-icon">&#x1F552;</div>
            <div
              className={`mgmt-meta-val${isFlashing ? ' eta-flashing' : ''}`}
              style={etaSeconds !== null ? { color: etaColor(etaSeconds, status), fontWeight: 700 } : {}}
            >
              {etaSeconds !== null ? etaDisplay(etaSeconds) : eta}
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

export default function Management () {
  const { user } = useAuth();
  const { timerPhases, tick, startEtaForOrder, startInTransitTimer } = useEta();
  const scrollerRef = useRef(null);
  const modalRef = useRef(null);

  const [drivers, setDrivers] = useState([]);
  const [driversLoading, setDriversLoading] = useState(true);
  const [driversError, setDriversError] = useState('');

  const [deliveries, setDeliveries] = useState([]);
  const [deliveriesLoading, setDeliveriesLoading] = useState(true);
  const [rawOrders, setRawOrders] = useState([]);
  const hasFetchedOnce = useRef(false);
  const lastOrdersJsonRef = useRef('');

  const [assigningDeliveryId, setAssigningDeliveryId] = useState(null);
  const [availableDrivers, setAvailableDrivers] = useState([]);
  const [availableDriversLoading, setAvailableDriversLoading] = useState(false);
  const [assignError, setAssignError] = useState('');

  const [openStatusMenuId, setOpenStatusMenuId] = useState(null);
  const [statusUpdateError, setStatusUpdateError] = useState('');

  const closeAssignModal = useCallback(() => {
    setAssigningDeliveryId(null);
    setAvailableDrivers([]);
    setAssignError('');
  }, []);

  const handleAssign = useCallback((id) => setAssigningDeliveryId(id), []);

  useEtaInitialize(rawOrders);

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

  // Auto-transition orders when timers expire
  useEffect(() => {
    rawOrders.forEach(order => {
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
  }, [rawOrders, timerPhases, startEtaForOrder, startInTransitTimer, updateOrderStatus]);


  const fetchDrivers = useCallback(async () => {
    try {
      setDriversLoading(true);
      setDriversError('');

      const res = await fetch(`${API_BASE}/api/drivers.php`, {
        cache: 'no-store',
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = await res.json();

      if (!data.success || !Array.isArray(data.drivers)) {
        throw new Error(data.error || 'Invalid drivers response');
      }

      setDrivers(
        data.drivers.map((driver) => ({
          id: driver.id,
          name: driver.name || 'Unnamed Driver',
          status: normalizeDriverStatus(driver.status),
          phone: driver.phone || '',
          address: driver.address || 'Unknown address',
          photo: driver.photo || '',
        }))
      );
    } catch (err) {
      console.error('Failed to load drivers:', err);
      setDriversError('Failed to load drivers.');
    } finally {
      setDriversLoading(false);
    }
  }, []);

  const fetchDeliveries = useCallback(async () => {
    if (!user?.email) {
      setDeliveries([]);
      setDeliveriesLoading(false);
      return;
    }

    try {
      if (!hasFetchedOnce.current) setDeliveriesLoading(true);

      const res = await fetch(
        `${API_BASE}/api/orders.php?email=${encodeURIComponent(user.email)}`,
        { cache: 'no-store' }
      );

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = await res.json();

      if (data.success && Array.isArray(data.orders)) {
        const newJson = JSON.stringify(data.orders);
        if (newJson !== lastOrdersJsonRef.current) {
          lastOrdersJsonRef.current = newJson;
          setRawOrders(data.orders);
          setDeliveries(
            data.orders.map((o) => ({
              id: o.order_id,
              courier: o.driver || 'Unassigned',
              pickUp: o.address || '',
              status: o.status || '',
              eta: o.eta || '',
            }))
          );
        }
      } else {
        setRawOrders([]);
        setDeliveries([]);
      }
    } catch (err) {
      console.error('Failed to load orders:', err);
      setDeliveries([]);
    } finally {
      hasFetchedOnce.current = true;
      setDeliveriesLoading(false);
    }
  }, [user?.email]);

  const updateDriverStatus = useCallback(
    async (driverId, newStatus) => {
      try {
        setStatusUpdateError('');

        const res = await fetch(`${API_BASE}/api/drivers.php`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: driverId,
            status: newStatus,
          }),
        });

        const data = await res.json();

        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to update driver status');
        }

        setOpenStatusMenuId(null);
        await Promise.all([fetchDrivers(), fetchDeliveries()]);
      } catch (err) {
        console.error('Update driver status failed:', err);
        setStatusUpdateError(err.message || 'Failed to update driver status');
      }
    },
    [fetchDrivers, fetchDeliveries]
  );

  const quickToggleStatus = useCallback(
    async (driver) => {
      const current = normalizeDriverStatus(driver.status);
      let nextStatus = 'offline';

      if (current === 'available') nextStatus = 'offline';
      else if (current === 'offline') nextStatus = 'available';
      else if (current === 'busy') nextStatus = 'available';

      await updateDriverStatus(driver.id, nextStatus);
    },
    [updateDriverStatus]
  );

  const handleAssignDriver = useCallback(
    async (driverName) => {
      if (!assigningDeliveryId) return;

      try {
        setAssignError('');

        const res = await fetch(`${API_BASE}/api/orders.php`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            order_id: assigningDeliveryId,
            driver: driverName,
          }),
        });

        const data = await res.json();

        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to assign driver.');
        }

        await Promise.all([fetchDrivers(), fetchDeliveries()]);
        closeAssignModal();
      } catch (err) {
        console.error('Assign driver failed:', err);
        setAssignError(err.message || 'Network error. Please try again.');
      }
    },
    [assigningDeliveryId, fetchDrivers, fetchDeliveries, closeAssignModal]
  );

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  useEffect(() => {
    fetchDeliveries();

    // Poll for delivery updates every 2 seconds
    const pollInterval = setInterval(fetchDeliveries, 2000);
    return () => clearInterval(pollInterval);
  }, [fetchDeliveries]);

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

  useEffect(() => {
    if (!assigningDeliveryId) return;

    const controller = new AbortController();

    const loadAvailableDrivers = async () => {
      try {
        setAvailableDriversLoading(true);
        setAssignError('');

        const res = await fetch(
          `${API_BASE}/api/drivers.php?status=available`,
          { signal: controller.signal, cache: 'no-store' }
        );

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = await res.json();

        if (!data.success || !Array.isArray(data.drivers)) {
          throw new Error(data.error || 'Failed to load available drivers');
        }

        setAvailableDrivers(
          data.drivers.map((driver) => ({
            id: driver.id,
            name: driver.name || 'Unnamed Driver',
            status: normalizeDriverStatus(driver.status),
            phone: driver.phone || '',
            address: driver.address || 'Unknown address',
            photo: driver.photo || '',
          }))
        );
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Failed to load available drivers:', err);
          setAssignError('Failed to load available drivers.');
        }
      } finally {
        setAvailableDriversLoading(false);
      }
    };

    loadAvailableDrivers();
    return () => controller.abort();
  }, [assigningDeliveryId]);

  useEffect(() => {
    if (!assigningDeliveryId && openStatusMenuId === null) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (assigningDeliveryId) closeAssignModal();
        if (openStatusMenuId !== null) setOpenStatusMenuId(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [assigningDeliveryId, openStatusMenuId, closeAssignModal]);

  useEffect(() => {
    if (assigningDeliveryId) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [assigningDeliveryId]);

  const visibleDrivers = useMemo(() => drivers, [drivers]);

  const pastMessengers = useMemo(
    () =>
      visibleDrivers.filter((d) => {
        const status = normalizeDriverStatus(d.status);
        return status === 'busy' || status === 'offline';
      }),
    [visibleDrivers]
  );

  const nearbyMessengers = useMemo(
    () =>
      visibleDrivers.filter(
        (d) => normalizeDriverStatus(d.status) === 'available'
      ),
    [visibleDrivers]
  );

  const pendingDeliveries = useMemo(
    () =>
      deliveries.filter(
        (d) => String(d.status || '').toUpperCase() !== 'DELIVERED'
      ),
    [deliveries]
  );

  const deliveryEtaSeconds = useMemo(() => {
    const map = {};
    pendingDeliveries.forEach((d) => {
      const raw = rawOrders.find((o) => o.order_id === d.id);
      map[d.id] = raw ? etaSecondsForOrder(raw, timerPhases) : null;
    });
    return map;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, timerPhases, pendingDeliveries, rawOrders]);

  const stats = useMemo(
    () => [
      { label: 'Avg.Time of Delivery:', value: '22 mins' },
      { label: 'Pending deliveries:', value: pendingDeliveries.length },
      { label: 'Available Couriers:', value: nearbyMessengers.length },
      {
        label: 'Assigned Orders:',
        value: deliveries.filter(
          (d) => d.courier && d.courier !== 'Unassigned'
        ).length,
      },
    ],
    [pendingDeliveries.length, nearbyMessengers.length, deliveries]
  );

  return (
    <div className="mgmt-layout">
      <Sidebar />

      <main className="mgmt-main">
        <DashTopBar />

        <section className="mgmt-stats" aria-label="Summary statistics">
          {stats.map((s) => (
            <div className="mgmt-stat" key={s.label}>
              <div className="mgmt-stat__label">{s.label}</div>
              <div className="mgmt-stat__value">{s.value}</div>
            </div>
          ))}
        </section>

        <section className="mgmt-grid">
          <div className="mgmt-panel">
            <div className="mgmt-panel__header">
              <div className="mgmt-panel__title">Courier Availability</div>
              <div className="mgmt-panel__hint">Scroll &uarr;</div>
            </div>

            {statusUpdateError && (
              <div className="mgmt-modal__error">{statusUpdateError}</div>
            )}

            <div className="mgmt-couriers-list">
              {driversLoading ? (
                <div className="mgmt-modal__status">Loading drivers…</div>
              ) : driversError ? (
                <div className="mgmt-modal__error">{driversError}</div>
              ) : (
                <>
                  <div className="mgmt-couriers-label">Past messengers</div>

                  {pastMessengers.length === 0 ? (
                    <div className="mgmt-modal__status">
                      No past messengers.
                    </div>
                  ) : (
                    pastMessengers.map((driver) => (
                      <div className="mgmt-courier-card" key={driver.id}>
                        <div className="mgmt-courier__left">
                          <div className="mgmt-courier__photo">
                            {driver.photo ? (
                              <img src={driver.photo} alt={driver.name} />
                            ) : (
                              <span>{getInitial(driver.name)}</span>
                            )}
                          </div>

                          <div className="mgmt-courier__info">
                            <div className="mgmt-courier__name-row">
                              <div className="mgmt-courier__name">
                                {driver.name}
                              </div>
                              <div className="mgmt-status-wrap">
                                <button
                                  type="button"
                                  className={`mgmt-badge mgmt-badge--${normalizeDriverStatus(
                                    driver.status
                                  )} mgmt-status-trigger`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenStatusMenuId((prev) => (prev === driver.id ? null : driver.id));
                                  }}
                                  aria-label={`Change status for ${driver.name}`}
                                >
                                  {prettyDriverStatus(driver.status)}
                                </button>

                                {openStatusMenuId === driver.id && (
                                  <div className="mgmt-status-menu">
                                    <button
                                      type="button"
                                      className="mgmt-status-option"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        updateDriverStatus(driver.id, 'available');
                                      }}
                                    >
                                      Available
                                    </button>

                                    <button
                                      type="button"
                                      className="mgmt-status-option"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        updateDriverStatus(driver.id, 'busy');
                                      }}
                                    >
                                      Busy
                                    </button>

                                    <button
                                      type="button"
                                      className="mgmt-status-option"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        updateDriverStatus(driver.id, 'offline');
                                      }}
                                    >
                                      Offline
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="mgmt-courier__addr">
                              {driver.address}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="mgmt-x-btn"
                          aria-label={`Quick toggle status for ${driver.name}`}
                          title="Quick toggle status"
                          onClick={(e) => {
                            e.stopPropagation();
                            quickToggleStatus(driver);
                          }}
                        >
                          &#x2715;
                        </button>
                      </div>
                    ))
                  )}

                  <div className="mgmt-couriers-label">Nearby Messenger</div>

                  {nearbyMessengers.length === 0 ? (
                    <div className="mgmt-modal__status">
                      No available drivers.
                    </div>
                  ) : (
                    nearbyMessengers.map((driver) => (
                      <div className="mgmt-courier-card" key={driver.id}>
                        <div className="mgmt-courier__left">
                          <div className="mgmt-courier__photo">
                            {driver.photo ? (
                              <img src={driver.photo} alt={driver.name} />
                            ) : (
                              <span>{getInitial(driver.name)}</span>
                            )}
                          </div>

                          <div className="mgmt-courier__info">
                            <div className="mgmt-courier__name-row">
                              <div className="mgmt-courier__name">
                                {driver.name}
                              </div>
                              <div className="mgmt-status-wrap">
                                <button
                                  type="button"
                                  className={`mgmt-badge mgmt-badge--${normalizeDriverStatus(
                                    driver.status
                                  )} mgmt-status-trigger`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenStatusMenuId((prev) => (prev === driver.id ? null : driver.id));
                                  }}
                                  aria-label={`Change status for ${driver.name}`}
                                >
                                  {prettyDriverStatus(driver.status)}
                                </button>

                                {openStatusMenuId === driver.id && (
                                  <div className="mgmt-status-menu">
                                    <button
                                      type="button"
                                      className="mgmt-status-option"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        updateDriverStatus(driver.id, 'available');
                                      }}
                                    >
                                      Available
                                    </button>

                                    <button
                                      type="button"
                                      className="mgmt-status-option"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        updateDriverStatus(driver.id, 'busy');
                                      }}
                                    >
                                      Busy
                                    </button>

                                    <button
                                      type="button"
                                      className="mgmt-status-option"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        updateDriverStatus(driver.id, 'offline');
                                      }}
                                    >
                                      Offline
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="mgmt-courier__addr">
                              {driver.address}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="mgmt-x-btn"
                          aria-label={`Quick toggle status for ${driver.name}`}
                          title="Quick toggle status"
                          onClick={(e) => {
                            e.stopPropagation();
                            quickToggleStatus(driver);
                          }}
                        >
                          &#x2715;
                        </button>
                      </div>
                    ))
                  )}
                </>
              )}
            </div>
          </div>

          <div className="mgmt-panel">
            <div className="mgmt-panel__header">
              <div className="mgmt-panel__title">Pending Deliveries</div>
              <div className="mgmt-panel__hint">Swipe for more &rarr;</div>
            </div>

            <div className="mgmt-deliveries-scroller" ref={scrollerRef}>
              {deliveriesLoading ? (
                <div className="mgmt-modal__status">Loading deliveries…</div>
              ) : pendingDeliveries.length === 0 ? (
                <div className="mgmt-modal__status">
                  No deliveries found.
                </div>
              ) : (
                pendingDeliveries.map((d) => (
                  <DeliveryCard
                    key={d.id}
                    id={d.id}
                    courier={d.courier}
                    pickUp={d.pickUp}
                    status={d.status}
                    eta={d.eta}
                    etaSeconds={deliveryEtaSeconds[d.id] ?? null}
                    onAssign={handleAssign}
                  />
                ))
              )}
            </div>
          </div>
        </section>
      </main>

      {assigningDeliveryId && (
        <div
          className="mgmt-modal-overlay"
          onClick={closeAssignModal}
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
                onClick={closeAssignModal}
                aria-label="Close"
              >
                &#x2715;
              </button>
            </div>

            <div className="mgmt-modal__body">
              {availableDriversLoading ? (
                <div className="mgmt-modal__status">Loading drivers…</div>
              ) : availableDrivers.length === 0 && !assignError ? (
                <div className="mgmt-modal__status">
                  No available drivers.
                </div>
              ) : (
                availableDrivers.map((driver) => (
                  <button
                    type="button"
                    key={driver.id}
                    className="mgmt-modal__driver"
                    onClick={() => handleAssignDriver(driver.name)}
                  >
                    <div className="mgmt-modal__driver-photo">
                      {getInitial(driver.name)}
                    </div>

                    <div className="mgmt-modal__driver-info">
                      <div className="mgmt-modal__driver-name">
                        {driver.name}
                      </div>
                      <div className="mgmt-modal__driver-addr">
                        {driver.address}
                      </div>
                    </div>

                    <span className="mgmt-badge mgmt-badge--available">
                      Available
                    </span>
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
