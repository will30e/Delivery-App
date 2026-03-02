import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import './Management.css';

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

const DELIVERIES = [
  { id: '#DEL-1024', courier: 'Sarah Jennings', pickUp: '123 Main St. Downtown', dropOff: '67 Rice Lane, Kings park', items: 4, eta: '20mins' },
  { id: '#DEL-1025', courier: 'Marcus Hill', pickUp: '88 Market St. Uptown', dropOff: '12 Ocean Ave, Bayview', items: 2, eta: '14mins' },
  { id: '#DEL-1026', courier: 'Nina Patel', pickUp: '5 Union Sq, Center', dropOff: '221 Pine Rd, West End', items: 6, eta: '28mins' },
  { id: '#DEL-1027', courier: 'Aisha Brown', pickUp: '44 River Rd, East', dropOff: '9 Lake Dr, Northside', items: 3, eta: '19mins' },
  { id: '#DEL-1028', courier: 'Carlos Vega', pickUp: '300 5th Ave, Midtown', dropOff: '17 Pearl St, Harbor', items: 5, eta: '31mins' },
  { id: '#DEL-1029', courier: 'Theo Grant', pickUp: '19 Broadway, South', dropOff: '66 Hill St, Ridge', items: 1, eta: '10mins' },
  { id: '#DEL-1030', courier: 'Zara Khan', pickUp: '72 Cedar St, West', dropOff: '4 Maple Ave, Old Town', items: 7, eta: '36mins' },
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

  const [couriers, setCouriers] = useState(INITIAL_COURIERS);
  const [menuOpen, setMenuOpen] = useState(false);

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

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const removeCourier = (id) => {
    setCouriers((prev) => prev.filter((c) => c.id !== id));
  };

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
              {DELIVERIES.map((d) => (
                <div className="mgmt-delivery-card" key={d.id}>
                  <div className="mgmt-del__id">{d.id}</div>
                  <div className="mgmt-del__courier">Your Courier: {d.courier}</div>

                  <div className="mgmt-route">
                    <div className="mgmt-route__pin">&#x1F4CD;</div>
                    <div>
                      <div className="mgmt-route__label">Pick up:</div>
                      <div className="mgmt-route__addr">{d.pickUp}</div>
                    </div>
                  </div>
                  <div className="mgmt-divider" />
                  <div className="mgmt-route">
                    <div className="mgmt-route__pin">&#x1F4CD;</div>
                    <div>
                      <div className="mgmt-route__label">Drop off:</div>
                      <div className="mgmt-route__addr">{d.dropOff}</div>
                    </div>
                  </div>

                  <div className="mgmt-del__meta">
                    <div className="mgmt-meta-item">
                      <div className="mgmt-meta-icon">&#x1F4E6;</div>
                      <div className="mgmt-meta-val">{d.items} item{d.items !== 1 ? 's' : ''}</div>
                    </div>
                    <div className="mgmt-meta-item">
                      <div className="mgmt-meta-icon">&#x1F552;</div>
                      <div className="mgmt-meta-val">{d.eta}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
