import { Link, useLocation } from 'react-router-dom';
import './Navbar.css';

export default function Navbar() {
  const location = useLocation();
  const isAuthPage = ['/login', '/register', '/forgot-password', '/confirm'].includes(
    location.pathname
  );

  return (
    <nav className="navbar">
      <div className="navbar__container">
        <Link to="/" className="navbar__brand">
          Shallow Seek
        </Link>

        <div className="navbar__actions">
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
        </div>
      </div>
    </nav>
  );
}
