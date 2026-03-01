import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import './Orders.css';

const API_BASE = import.meta.env.VITE_API_BASE || '';

export default function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      if (!user?.email) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(
          `${API_BASE}/api/orders.php?email=${encodeURIComponent(user.email)}`
        );
        const data = await res.json();
        if (data.success && Array.isArray(data.orders)) {
          setOrders(data.orders);
        }
      } catch {
        // Silently fail — table will show empty
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [user]);

  const filtered = orders.filter((order) => {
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
        {/* Top bar */}
        <div className="orders-topbar">
          <div className="orders-topbar__right">
            <span className="orders-topbar__brand">Shallow Seek</span>
            <div className="orders-topbar__avatar">
              <span className="orders-topbar__avatar-img">
                {user?.email?.charAt(0).toUpperCase() || 'U'}
              </span>
              <svg className="orders-topbar__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </div>
        </div>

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
                      No orders found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((order) => (
                    <tr key={order.order_id}>
                      <td className="orders-table__id">{order.order_id}</td>
                      <td>{order.address}</td>
                      <td>{order.driver}</td>
                      <td>{order.status}</td>
                      <td>{order.eta}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

