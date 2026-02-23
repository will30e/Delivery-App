import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <main className="dashboard">
      <div className="dashboard__container">
        <div className="dashboard__header">
          <div>
            <h1 className="dashboard__title">Dashboard</h1>
            <p className="dashboard__welcome">
              Welcome back, {user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="dashboard__logout"
          >
            Logout
          </button>
        </div>

        <div className="dashboard__content">
          <div className="dashboard__card">
            <h2 className="dashboard__card-title">Your Deliveries</h2>
            <p className="dashboard__card-text">
              No active deliveries. Your tracked orders will appear here.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

