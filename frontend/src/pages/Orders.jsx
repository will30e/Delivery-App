import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import DashTopBar from '../components/DashTopBar';
import './Orders.css';

const API_BASE = import.meta.env.VITE_API_BASE || import.meta.env.BASE_URL.replace(/\/$/, '');
const STATUSES = ['New', 'In Transit', 'Delivered', 'Cancelled'];

export default function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [driverFilter, setDriverFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async (status, driver) => {
    if (!user?.email) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const params = new URLSearchParams({ email: user.email });
      if (status) params.set('status', status);
      if (driver) params.set('driver', driver);

      const res = await fetch(`${API_BASE}/api/orders.php?${params}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.orders)) {
        setOrders(data.orders);
      } else {
        setOrders([]);
      }
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchOrders(statusFilter, driverFilter);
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

