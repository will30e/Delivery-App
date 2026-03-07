import { Link } from 'react-router-dom';
import './AuthLayout.css';

export default function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <div className="auth-layout__card">
        <h1 className="auth-layout__brand">Shallow Seek</h1>
        {children}
        <p className="auth-layout__legal">
          By clicking continue, you agree to our{' '}
          <Link to="/terms" className="auth-layout__legal-link">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="auth-layout__legal-link">
            Privacy Policy
          </Link>
        </p>
      </div>
    </div>
  );
}

