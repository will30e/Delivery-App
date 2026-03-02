import { useState, useRef, useEffect, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './DashTopBar.css';

export default function DashTopBar({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const profileRef = useRef(null);

  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const handleClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  const handleLogout = useCallback(() => {
    logout();
    navigate('/', { replace: true });
  }, [logout, navigate]);

  return (
    <header className="dtb">
      <div className="dtb__bar">
        {/* Hamburger — visible on mobile only */}
        <button
          type="button"
          className="dtb__hamburger"
          onClick={() => setMobileNavOpen((v) => !v)}
          aria-label={mobileNavOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={mobileNavOpen}
        >
          <span className={`dtb__hamburger-icon ${mobileNavOpen ? 'dtb__hamburger-icon--open' : ''}`} />
        </button>

        {/* Optional page-specific content (e.g. search input) */}
        <div className="dtb__slot">{children}</div>

        {/* Brand + avatar + profile dropdown */}
        <div className="dtb__profile" ref={profileRef}>
          <span className="dtb__brand">Shallow Seek</span>
          <div
            className="dtb__avatar"
            onClick={(e) => { e.stopPropagation(); setProfileOpen(!profileOpen); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setProfileOpen(!profileOpen); } }}
            tabIndex={0}
            role="button"
            aria-label="Open profile menu"
          >
            {user?.email?.charAt(0).toUpperCase() || 'U'}
          </div>
          <svg className="dtb__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
          </svg>

          {profileOpen && (
            <div className="dtb__menu" role="menu">
              <div className="dtb__menu-item" role="menuitem" onClick={() => { setProfileOpen(false); navigate('/login'); }}>
                Change ID
              </div>
              <div className="dtb__menu-item" role="menuitem" onClick={() => { setProfileOpen(false); handleLogout(); }}>
                Logout
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile nav drawer */}
      {mobileNavOpen && (
        <nav className="dtb__mobile-nav" aria-label="Mobile navigation">
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `dtb__mobile-link ${isActive ? 'dtb__mobile-link--active' : ''}`}
            onClick={() => setMobileNavOpen(false)}
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/orders"
            className={({ isActive }) => `dtb__mobile-link ${isActive ? 'dtb__mobile-link--active' : ''}`}
            onClick={() => setMobileNavOpen(false)}
          >
            Orders
          </NavLink>
          <NavLink
            to="/management"
            className={({ isActive }) => `dtb__mobile-link ${isActive ? 'dtb__mobile-link--active' : ''}`}
            onClick={() => setMobileNavOpen(false)}
          >
            Management
          </NavLink>
        </nav>
      )}
    </header>
  );
}
