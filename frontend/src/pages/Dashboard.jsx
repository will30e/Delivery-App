import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import DashTopBar from '../components/DashTopBar';
import './Dashboard.css';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import DashTopBar from '../components/DashTopBar';
import './Dashboard.css';
import { MapContainer, TileLayer, Marker, Popup, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const API_BASE = import.meta.env.VITE_API_BASE || '';

const FALLBACK_LOCATION = [42.8864, -78.8784]; // Buffalo

function humanStatus (status) {
  switch (status) {
    case 'NEW': return 'New';
    case 'IN_QUEUE': return 'In Queue';
    case 'IN_TRANSIT': return 'In Transit';
    case 'DELIVERED': return 'Delivered';
    default: return status || '';
  }
}

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const deliveryIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function RecenterMap ({ center }) {
  const map = useMap();

  useEffect(() => {
    if (center) {
      map.setView(center, 12);
    }
  }, [center, map]);

  return null;
}

async function geocodeAddress (address) {
  try {
    const fullAddress = `${address}, Buffalo, NY`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(fullAddress)}`;

    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
      },
    });

    if (!res.ok) throw new Error(`Geocode failed: ${res.status}`);

    const data = await res.json();
    if (!data || data.length === 0) return null;

    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
    };
  } catch (err) {
    console.error('Geocoding error:', address, err);
    return null;
  }
}

function humanStatus (status) {
  switch (status) {
    case 'NEW': return 'New';
    case 'IN_QUEUE': return 'In Queue';
    case 'IN_TRANSIT': return 'In Transit';
    case 'DELIVERED': return 'Delivered';
    default: return status || '';
  }
}

export default function Dashboard () {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [counts, setCounts] = useState({ NEW: 0, IN_QUEUE: 0, IN_TRANSIT: 0, DELIVERED: 0 });
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState(false);

  const [userLocation, setUserLocation] = useState(FALLBACK_LOCATION);
  const [geoDenied, setGeoDenied] = useState(false);

  useEffect(() => {
    if (!user?.email) return;

    const load = async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/orders_summary.php?email=${encodeURIComponent(user.email)}`,
          { cache: 'no-store' }
        );

        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        if (data.success) {
          setCounts(data.counts || { NEW: 0, IN_QUEUE: 0, IN_TRANSIT: 0, DELIVERED: 0 });

          const rawOrders = data.orders || [];

          const geocodedOrders = await Promise.all(
            rawOrders.map(async (o) => {
              const geo = await geocodeAddress(o.address);
              return {
                ...o,
                dest_lat: geo?.lat ?? null,
                dest_lng: geo?.lng ?? null,
              };
            })
          );

          setOrders(geocodedOrders);
          setError(false);
        } else {
          setError(true);
        }
      } catch (err) {
        console.error(err);
        setError(true);
      }
    };

    load();
  }, [user]);

  useEffect(() => {
    if (!navigator.geolocation) {
      setGeoDenied(true);
      setUserLocation(FALLBACK_LOCATION);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation([position.coords.latitude, position.coords.longitude]);
        setGeoDenied(false);
      },
      () => {
        setGeoDenied(true);
        setUserLocation(FALLBACK_LOCATION);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  const stats = [
    { title: 'New Orders', value: counts.NEW },
    { title: 'In Queue', value: counts.IN_QUEUE },
    { title: 'In Transit', value: counts.IN_TRANSIT },
    { title: 'Delivered', value: counts.DELIVERED },
  ];

  const deliveryMarkers = orders.filter(
    (o) => o.dest_lat !== null && o.dest_lng !== null
  );

  return (
    <div className="dash-layout">
      <Sidebar />

      <main className="dash-main">
        <DashTopBar>
          <div className="dash-topbar__search-wrap">
            <input
              type="text"
              className="dash-topbar__search"
              placeholder="Where are you delivering?...."
            />
          </div>
        </DashTopBar>

        <section className="dash-cards" aria-label="Summary cards">
          {stats.map((s) => (
            <div className="dash-card" key={s.title}>
              <div className="dash-card__title">{s.title}</div>
              <div className="dash-card__num">{s.value}</div>
            </div>
          ))}
        </section>

        <div className="dash-cta-row">
          <button
            type="button"
            className="dash-cta-btn"
            onClick={() => alert('Placeholder: Find courier (not implemented).')}
          >
            Find a new courier
          </button>
        </div>

        {error && (
          <div className="dash-error">
            Failed to load orders from database.
          </div>
        )}

        {geoDenied && (
          <div className="dash-warning">
            Location permission denied. Showing fallback location.
          </div>
        )}

        <section className="dash-panel" aria-label="Orders table">
          <div className="dash-panel__title">Order</div>
          <table className="dash-table">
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
              {orders.length === 0 ? (
                <tr>
                  <td colSpan="5" className="dash-table__empty">
                    No orders found.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr
                    key={o.order_id}
                    className="dash-table__row"
                    tabIndex={0}
                    role="link"
                    onClick={() => navigate(`/orders?id=${encodeURIComponent(o.order_id)}`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        navigate(`/orders?id=${encodeURIComponent(o.order_id)}`);
                      }
                    }}
                  >
                    <td className="dash-table__id">{o.order_id}</td>
                    <td>{o.address}</td>
                    <td>{o.driver}</td>
                    <td>{humanStatus(o.status)}</td>
                    <td>{o.eta}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        <section className="dash-map-section" aria-label="Delivery map">
          <div className="dash-panel__title">Delivery Map</div>

          <div className="dash-map-real">
            <MapContainer
              center={userLocation}
              zoom={12}
              scrollWheelZoom={true}
              style={{ height: '100%', width: '100%' }}
            >
              <RecenterMap center={userLocation} />

              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              <Marker position={userLocation} icon={userIcon}>
                <Tooltip>Your Location</Tooltip>
                <Popup>
                  <strong>Your Location</strong>
                </Popup>
              </Marker>

              {deliveryMarkers.map((o) => (
                <Marker
                  key={o.order_id}
                  position={[o.dest_lat, o.dest_lng]}
                  icon={deliveryIcon}
                >
                  <Popup>
                    <div>
                      <div><strong>Order ID:</strong> {o.order_id}</div>
                      <div><strong>Address:</strong> {o.address}</div>
                      <div><strong>Status:</strong> {humanStatus(o.status)}</div>
                      <div><strong>Driver:</strong> {o.driver}</div>
                      <div><strong>ETA:</strong> {o.eta}</div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>

            {deliveryMarkers.length === 0 && (
              <div className="dash-map-empty">No active deliveries</div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
