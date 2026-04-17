import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEta, useEtaInitialize, etaColor, etaDisplay, etaSecondsForOrder, etaIsFlashing } from '../context/EtaContext';
import { API_BASE, formatOrderStatus } from '../config';
import Sidebar from '../components/Sidebar';
import DashTopBar from '../components/DashTopBar';
import DeliveryMap from '../components/DeliveryMap';
import './Dashboard.css';

export default function Dashboard () {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { timerPhases, startEtaForOrder, startInTransitTimer } = useEta();
  const etaInitialize = useEtaInitialize;

  const [counts, setCounts] = useState({
    new: 0,
    in_queue: 0,
    in_transit: 0,
    delivered: 0,
  });
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [drivers, setDrivers] = useState([]);
  const [selectedDriver, setSelectedDriver] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [mapDrivers, setMapDrivers] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [selectionMessage, setSelectionMessage] = useState('');

  // Added only
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [showPersonalInfoPanel, setShowPersonalInfoPanel] = useState(false);
  const [userIdInput, setUserIdInput] = useState(user?.name || user?.email || '');

  const selectedOrder = selectedOrderId
    ? orders.find((order) => order.order_id === selectedOrderId) || null
    : null;

  const profileLabel =
    user?.name?.trim()?.charAt(0)?.toUpperCase() ||
    user?.email?.trim()?.charAt(0)?.toUpperCase() ||
    'U';

  const currentProfileText = user?.name || user?.email || 'Current User';

  useEffect(() => {
    setUserIdInput(user?.name || user?.email || '');
  }, [user]);

  const loadOrders = useCallback(async () => {
    try {
      const email = user?.email;

      if (!email) {
        console.error('No authenticated user email found');
        setError(true);
        return;
      }

      const res = await fetch(
        `${API_BASE}/api/orders.php?email=${encodeURIComponent(email)}`,
        { cache: 'no-store' }
      );

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = await res.json();
      console.log('API counts:', data.counts);
      console.log('API orders:', data.orders);

      if (data.success) {
        const nextOrders = data.orders || [];

        setCounts({
          new: data.counts?.NEW || 0,
          in_queue: data.counts?.IN_QUEUE || 0,
          in_transit: data.counts?.IN_TRANSIT || 0,
          delivered: data.counts?.DELIVERED || 0,
        });

        setOrders(nextOrders);
        setError(false);

        if (selectedOrderId) {
          const refreshedSelected = nextOrders.find((order) => order.order_id === selectedOrderId);
          if (refreshedSelected) {
            if (refreshedSelected.latitude == null || refreshedSelected.longitude == null) {
              setSelectionMessage('Location unavailable for this order.');
            } else {
              setSelectionMessage('');
            }
          } else {
            setSelectedOrderId('');
            setSelectionMessage('');
          }
        }
      } else {
        setError(true);
      }
    } catch (err) {
      console.error(err);
      setError(true);
    }
  }, [selectedOrderId, user?.email]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // Documenting Polling per task card #102. 5000ms = 5 seconds, nostore caching async callback
  useEffect(() => {
    if (!user?.email) return;

    const fetchMapDrivers = async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/map.php?email=${encodeURIComponent(user.email)}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (data.success) setMapDrivers(data.drivers);
      } catch (err) {
        console.error(err);
      }
    };

    fetchMapDrivers();
    const id = setInterval(fetchMapDrivers, 5000);
    return () => clearInterval(id);
  }, [user?.email]);

  const loadDrivers = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/drivers.php?status=available`, { cache: 'no-store' });
      const data = await res.json();

      if (data.success) {
        setDrivers(data.drivers || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const generateOrderId = () => {
    const ts = Math.floor(Date.now() / 1000);
    const suffix = String.fromCharCode(65 + Math.floor(Math.random() * 26));
    return `ORD${ts}${suffix}`;
  };

  const handleSelectOrder = (order) => {
    setSelectedOrderId(order.order_id);

    if (order.latitude == null || order.longitude == null) {
      setSelectionMessage('Location unavailable for this order.');
      return;
    }

    setSelectionMessage('');
  };

  const handleCreateOrder = async () => {
    if (!selectedDriver) {
      setModalError('Please select a driver.');
      return;
    }

    if (!address.trim()) {
      setModalError('Please enter an address.');
      return;
    }

    try {
      setSubmitting(true);
      setModalError('');

      const res = await fetch(`${API_BASE}/api/orders.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          order_id: generateOrderId(),
          email: user.email,
          address: address.trim(),
          driver: selectedDriver,
          status: 'NEW',
          eta: '25 min',
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create order');
      }

      setShowModal(false);
      setAddress('');
      setSelectedDriver('');
      await loadOrders();
    } catch (err) {
      setModalError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const stats = [
    { title: 'New Orders', value: counts.new },
    { title: 'In Queue', value: counts.in_queue },
    { title: 'In Transit', value: counts.in_transit },
    { title: 'Delivered', value: counts.delivered },
  ];

  return (
    <div className="dash-layout">
      <Sidebar />

      <main className="dash-main">
        <DashTopBar>
          <div className="dash-topbar__search-wrap">
           <input
            type="text"
            className="dash-topbar__search"
            placeholder="Where are you delivering?...."
           />
          </div>
        </DashTopBar>

        <section className="dash-cards" aria-label="Summary cards">
          {stats.map((s) => (
            <div className="dash-card" key={s.title}>
              <div className="dash-card__title">{s.title}</div>
              <div className="dash-card__num">{s.value}</div>
            </div>
          ))}
        </section>

        <div className="dash-cta-row">
          <button
            type="button"
            className="dash-cta-btn"
            onClick={async () => {
              setModalError('');
              await loadDrivers();
              setShowModal(true);
            }}
          >
            New Order
          </button>
        </div>

        {error && (
          <div className="dash-error">
            Failed to load orders from database.
          </div>
        )}

        <section className="dash-panel" aria-label="Orders table">
          <div className="dash-panel__title">Order</div>
          <table className="dash-table">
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
              {orders.length === 0 ? (
                <tr>
                  <td colSpan="5" className="dash-table__empty">
                    No orders found.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr
                    key={o.order_id}
                    className={`dash-table__row ${selectedOrderId === o.order_id ? 'dash-table__row--selected' : ''}`}
                    tabIndex={0}
                    role="button"
                    aria-pressed={selectedOrderId === o.order_id}
                    onClick={() => handleSelectOrder(o)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectOrder(o);
                      }
                    }}
                  >
                    <td className="dash-table__id">{o.order_id}</td>
                    <td>{o.address}</td>
                    <td>{o.driver}</td>
                    <td>{formatOrderStatus(o.status)}</td>
                    {(() => {
                      const secs = etaSecondsForOrder(o, timerPhases);
                      const isFlashing = etaIsFlashing(secs, o.status);
                      return (
                        <td
                          style={secs !== null ? {
                            color: etaColor(secs, o.status),
                            fontWeight: 700,
                            animation: isFlashing ? 'eta-flash 0.5s infinite' : 'none'
                          } : {}}
                        >
                          {secs !== null ? etaDisplay(secs) : o.eta}
                        </td>
                      );
                    })()}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        <section className="dash-map" aria-label="Delivery map">
          <DeliveryMap
            orders={orders}
            drivers={mapDrivers}
            selectedOrder={selectedOrder}
            selectionMessage={selectionMessage}
          />
        </section>

        {showPersonalInfoPanel && (
          <div className="profile-panel-overlay">
            <div
              className="profile-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Personal Information panel"
            >
              <h2 className="profile-panel__title">Personal Information</h2>

              <div className="profile-panel__avatar">
                {profileLabel}
              </div>

              <div className="profile-panel__current-text">
                {currentProfileText}
              </div>

              <label className="profile-panel__label" htmlFor="user-id-input">
                Change your user id
              </label>

              <input
                id="user-id-input"
                type="text"
                className="profile-panel__input"
                value={userIdInput}
                onChange={(e) => setUserIdInput(e.target.value)}
                placeholder="Enter new user id"
              />

              <div className="profile-panel__actions">
                <button
                  type="button"
                  className="profile-panel__btn profile-panel__btn--secondary"
                  onClick={() => {
                    setShowPersonalInfoPanel(false);
                    setUserIdInput(user?.name || user?.email || '');
                  }}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="profile-panel__btn profile-panel__btn--primary"
                  onClick={() => {
                    setShowPersonalInfoPanel(false);
                  }}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}

        {showModal && (
          <div className="order-modal-overlay">
            <div className="order-modal">
              <h2>Create New Order</h2>

              <label>Driver</label>
              <select
                value={selectedDriver}
                onChange={(e) => setSelectedDriver(e.target.value)}
                className="order-modal-input"
              >
                <option value="">-- Select driver --</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>

              <label>Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="order-modal-input"
                placeholder="Enter delivery address"
              />

              {modalError && <p className="order-modal-error">{modalError}</p>}

              <div className="order-modal-actions">
                <button onClick={() => setShowModal(false)}>Cancel</button>
                <button onClick={handleCreateOrder} disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}