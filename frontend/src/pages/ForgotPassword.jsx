import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import './AuthForms.css';

const API_BASE = import.meta.env.VITE_API_BASE || import.meta.env.BASE_URL.replace(/\/$/, '');

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // POST to a future forgot-password API endpoint
      const res = await fetch(`${API_BASE}/api/forgot-password.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (data.success) {
        navigate('/confirm');
      } else {
        setError(data.error || 'Could not send reset email.');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-form">
        <h2 className="auth-form__title">Forgot Password</h2>
        <p className="auth-form__description">
          Enter the email that you used to sign up for this app
        </p>

        {error && <p className="auth-form__error">{error}</p>}

        <form onSubmit={handleSubmit} className="auth-form__form">
          <input
            type="email"
            name="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="auth-form__input"
            autoComplete="email"
          />

          <button
            type="submit"
            className="auth-form__submit"
            disabled={loading}
          >
            {loading ? 'Sending…' : 'Send Reset Email'}
          </button>
        </form>
      </div>
    </AuthLayout>
  );
}

