import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import DashTopBar from '../components/DashTopBar';
import DeliveryMap from '../components/DeliveryMap';
import './Dashboard.css';



const API_BASE = import.meta.env.VITE_API_BASE || import.meta.env.BASE_URL.replace(/\/$/, '');

function humanStatus (status) {
  switch (status) {
    case 'NEW': return 'New';
    case 'IN_QUEUE': return 'In Queue';
    case 'IN_TRANSIT': return 'In Transit';
    case 'DELIVERED': return 'Delivered';
    default: return status || '';
  }
}

export default function Dashboard () {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [counts, setCounts] = useState({
    new: 0,
    in_queue: 0,
    in_transit: 0,
    delivered: 0,
  });
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const email = user?.email;

        if (!email) {
          console.error('No authenticated user email found');
          setError(true);
          return;
        }

        const res = await fetch(
          `${API_BASE}/api/orders_summary.php?email=${encodeURIComponent(email)}`,
          { cache: 'no-store' }
        );

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = await res.json();
        console.log('API counts:', data.counts);
        console.log('API orders:', data.orders);

        if (data.success) {
          setCounts({
            new: data.counts?.NEW || 0,
            in_queue: data.counts?.IN_QUEUE || 0,
            in_transit: data.counts?.IN_TRANSIT || 0,
            delivered: data.counts?.DELIVERED || 0,
          });

          setOrders(data.orders || []);
          setError(false);
        } else {
          setError(true);
        }
      } catch (err) {
        console.error(err);
        setError(true);
      }
    };

    load();
  }, [user]);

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
            onClick={() => alert('Placeholder: Find courier (not implemented).')}
          >
            Find a new courier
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
                    className="dash-table__row"
                    tabIndex={0}
                    role="link"
                    onClick={() => navigate(`/orders?id=${encodeURIComponent(o.order_id)}`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        navigate(`/orders?id=${encodeURIComponent(o.order_id)}`);
                      }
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

        <section className="dash-map" aria-label="Delivery map">
          <DeliveryMap orders={orders} />
        </section>
      </main>
    </div>
  );
}