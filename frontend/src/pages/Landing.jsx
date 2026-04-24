import { Link } from 'react-router-dom';
import { MapContainer, TileLayer } from 'react-leaflet';
import './Landing.css';

export default function Landing() {
  return (
    <main className="landing">
      <div className="landing__container">
        {/* Hero Section */}
        <div className="landing__hero">
          <div className="landing__hero-content">
            <span className="landing__badge">
              <span className="landing__badge-dot" />
              Live tracking available
            </span>
            <h1 className="landing__title">
              Every delivery.
              <br />
              One dashboard.
            </h1>
            <p className="landing__subtitle">
              Stop juggling tracking numbers. Shallow Seek brings all your
              orders into one clean view with real-time updates and smart
              notifications, so you can focus on delivering.
            </p>
            <Link to="/register" className="landing__cta">
              Start Tracking Free &rarr;
            </Link>
          </div>

          {/* Order Preview Card */}
          <div className="landing__preview">
            <div className="landing__preview-card">
              <div className="landing__preview-header">
                <span className="landing__preview-order">Order #07001</span>
                <span className="landing__preview-status">In Transit</span>
              </div>
              <div className="landing__preview-map">
                <MapContainer
                  center={[42.8864, -78.8784]}
                  zoom={13}
                  dragging={false}
                  zoomControl={false}
                  scrollWheelZoom={false}
                  doubleClickZoom={false}
                  touchZoom={false}
                  keyboard={false}
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                </MapContainer>
              </div>
              <div className="landing__preview-details">
                <div className="landing__preview-row">
                  <div className="landing__preview-field">
                    <span className="landing__preview-label">Driver</span>
                    <span className="landing__preview-value">Jay Patel</span>
                  </div>
                  <div className="landing__preview-field">
                    <span className="landing__preview-label">ETA</span>
                    <span className="landing__preview-value">12:45</span>
                  </div>
                </div>
                <div className="landing__preview-row">
                  <div className="landing__preview-field">
                    <span className="landing__preview-label">From</span>
                    <span className="landing__preview-value">Warehouse X</span>
                  </div>
                  <div className="landing__preview-field">
                    <span className="landing__preview-label">To</span>
                    <span className="landing__preview-value">Person B</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
