import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const DASHBOARD_PATHS = ['/dashboard', '/orders', '/management'];

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, logout } = useAuth();

  // Hide navbar on dashboard/orders/management pages (they have their own top bar)
  if (DASHBOARD_PATHS.includes(location.pathname)) {
    return null;
  }

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <nav className="navbar">
      <div className="navbar__container">
        <Link to="/" className="navbar__brand">
          Shallow Seek
        </Link>

        <div className="navbar__actions">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className="navbar__link">
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="navbar__btn navbar__btn--logout"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              {location.pathname !== '/login' && (
                <Link to="/login" className="navbar__link">
                  Sign In
                </Link>
              )}
              {location.pathname !== '/register' && (
                <Link to="/register" className="navbar__btn">
                  Sign Up
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
