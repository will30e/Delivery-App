import { Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import './AuthForms.css';

export default function Confirm() {
  return (
    <AuthLayout>
      <div className="auth-form">
        <h2 className="auth-form__title">Password reset</h2>
        <p className="auth-form__description">
          Your password has been successfully reset. Click confirm to set a new
          password.
        </p>

        <Link to="/login" className="auth-form__submit auth-form__submit--link">
          Confirm
        </Link>
      </div>
    </AuthLayout>
  );
}

