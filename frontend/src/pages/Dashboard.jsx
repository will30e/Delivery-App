import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import './Dashboard.css';

const API_BASE = import.meta.env.VITE_API_BASE || '';

function humanStatus(status) {
  switch (status) {
    case 'NEW': return 'New';
    case 'IN_QUEUE': return 'In Queue';
    case 'IN_TRANSIT': return 'In Transit';
    case 'DELIVERED': return 'Delivered';
    default: return status || '';
  }
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const menuRef = useRef(null);

  const [counts, setCounts] = useState({ NEW: 0, IN_QUEUE: 0, IN_TRANSIT: 0, DELIVERED: 0 });
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!user?.email) return;

    const load = async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/orders_summary.php?email=${encodeURIComponent(user.email)}`,
          { cache: 'no-store' }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        if (data.success) {
          setCounts(data.counts || { NEW: 0, IN_QUEUE: 0, IN_TRANSIT: 0, DELIVERED: 0 });
          setOrders(data.orders || []);
          setError(false);
        }
      } catch {
        setError(true);
      }
    };
    load();
  }, [user]);

  // Close profile menu on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const stats = [
    { title: 'New Orders', value: counts.NEW },
    { title: 'In Queue', value: counts.IN_QUEUE },
    { title: 'In Transit', value: counts.IN_TRANSIT },
    { title: 'Delivered', value: counts.DELIVERED },
  ];

  return (
    <div className="dash-layout">
      <Sidebar />

      <main className="dash-main">
        {/* Top bar */}
        <div className="dash-topbar">
          <div className="dash-topbar__search-wrap">
            <input
              type="text"
              className="dash-topbar__search"
              placeholder="Where are you delivering?...."
            />
          </div>

          <div className="dash-topbar__profile" ref={menuRef}>
            <span className="dash-topbar__brand">Shallow Seek</span>
            <div
              className="dash-topbar__avatar"
              onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMenuOpen(!menuOpen); } }}
              tabIndex={0}
              role="button"
              aria-label="Open profile menu"
            >
              {user?.email?.charAt(0).toUpperCase() || 'U'}
            </div>

            {menuOpen && (
              <div className="dash-topbar__menu" role="menu">
                <div
                  className="dash-topbar__menu-item"
                  role="menuitem"
                  onClick={() => { setMenuOpen(false); navigate('/login'); }}
                >
                  Change ID
                </div>
                <div
                  className="dash-topbar__menu-item"
                  role="menuitem"
                  onClick={() => { setMenuOpen(false); handleLogout(); }}
                >
                  Logout
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Summary cards */}
        <section className="dash-cards" aria-label="Summary cards">
          {stats.map((s) => (
            <div className="dash-card" key={s.title}>
              <div className="dash-card__title">{s.title}</div>
              <div className="dash-card__num">{s.value}</div>
            </div>
          ))}
        </section>

        {/* CTA */}
        <div className="dash-cta-row">
          <button
            type="button"
            className="dash-cta-btn"
            onClick={() => alert('Placeholder: Find courier (not implemented).')}
          >
            Find a new courier
          </button>
        </div>

        {/* Error banner */}
        {error && (
          <div className="dash-error">
            Failed to load orders from database.
          </div>
        )}

        {/* Orders table */}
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
                    className="dash-table__row"
                    tabIndex={0}
                    role="link"
                    onClick={() => navigate(`/orders?id=${encodeURIComponent(o.order_id)}`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ')
                        navigate(`/orders?id=${encodeURIComponent(o.order_id)}`);
                    }}
                  >
                    <td className="dash-table__id">{o.order_id}</td>
                    <td>{o.address}</td>
                    <td>{o.driver}</td>
                    <td>{humanStatus(o.status)}</td>
                    <td>{o.eta}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        {/* Map placeholder */}
        <section className="dash-map" aria-label="Map placeholder">
          Map Placeholder (not functional)
        </section>
      </main>
    </div>
  );
}
