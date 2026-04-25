import { Fragment, useEffect, useMemo, useState, useRef } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  Popup,
  Tooltip,
  useMap
} from 'react-leaflet';
import L from 'leaflet';
import { formatOrderStatus } from '../config';

// 修复 Vite / React 下 Leaflet 默认图标路径问题
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: new URL('leaflet/dist/images/marker-icon-2x.png', import.meta.url).href,
  iconUrl: new URL('leaflet/dist/images/marker-icon.png', import.meta.url).href,
  shadowUrl: new URL('leaflet/dist/images/marker-shadow.png', import.meta.url).href,
});

const ROUTE_COLORS = ['#2196F3', '#E91E63', '#4CAF50', '#FF9800', '#9C27B0', '#00BCD4'];

const DRIVER_STATUS_COLORS = {
  available: '#22c55e',
  busy: '#f97316',
  offline: '#9ca3af',
};

function createPinIcon(color) {
  return L.divIcon({
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="25" height="41" viewBox="0 0 25 41">
      <path d="M12.5 0C5.6 0 0 5.6 0 12.5C0 21.9 12.5 41 12.5 41S25 21.9 25 12.5C25 5.6 19.4 0 12.5 0Z" fill="${color}" stroke="#fff" stroke-width="1.5"/>
      <circle cx="12.5" cy="12.5" r="5" fill="#fff"/>
    </svg>`,
    className: '',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [0, -34],
  });
}

const driverIcons = {
  available: createPinIcon(DRIVER_STATUS_COLORS.available),
  busy: createPinIcon(DRIVER_STATUS_COLORS.busy),
  offline: createPinIcon(DRIVER_STATUS_COLORS.offline),
};

const destinationIcon = createPinIcon('#ef4444');

function getDriverIcon(status) {
  return driverIcons[status] || new L.Icon.Default();
}

function FitBounds ({ userLocation, orders }) {
  const map = useMap();

  useEffect(() => {
    const points = [];

    if (userLocation) {
      points.push([userLocation.lat, userLocation.lng]);
    }

    orders.forEach((o) => {
      if (o.latitude != null && o.longitude != null) {
        points.push([Number(o.latitude), Number(o.longitude)]);
      }
    });

    if (points.length === 1) {
      map.setView(points[0], 14);
    } else if (points.length > 1) {
      map.fitBounds(points, { padding: [40, 40] });
    }
  }, [map, userLocation, orders]);

  return null;
}

function SelectedOrderController ({ selectedOrder, markerRefs }) {
  const map = useMap();

  useEffect(() => {
    if (!selectedOrder || selectedOrder.latitude == null || selectedOrder.longitude == null) {
      return;
    }

    const lat = Number(selectedOrder.latitude);
    const lng = Number(selectedOrder.longitude);

    map.setView([lat, lng], 15, { animate: true });

    const marker = markerRefs.current[selectedOrder.order_id];
    if (marker?.openPopup) {
      marker.openPopup();
    }
  }, [map, markerRefs, selectedOrder]);

  return null;
}

export default function DeliveryMap({
  orders = [],
  drivers = [],
  selectedOrder = null,
  selectionMessage = '',
}) {

  const [userLocation, setUserLocation] = useState(null);
  const [geoError, setGeoError] = useState('');
  const markerRefs = useRef({});

  useEffect(() => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported in this browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setGeoError('');
      },
      () => {
        setGeoError('Location permission denied. Showing fallback map view.');
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, []);

  const deliveryOrders = useMemo(() => {
    return orders.filter(
      (o) => o.latitude != null && o.longitude != null
    );
  }, [orders]);

  const defaultCenter = userLocation
    ? [userLocation.lat, userLocation.lng]
    : deliveryOrders.length > 0
      ? [Number(deliveryOrders[0].latitude), Number(deliveryOrders[0].longitude)]
      : drivers.length > 0 && drivers[0].lat != null
        ? [drivers[0].lat, drivers[0].lng]
        : [42.8864, -78.8784]; // Buffalo fallback

  return (
      <div>
        {geoError && (
          <div className="dash-error" style={{ marginBottom: '12px' }}>
            {geoError}
          </div>
        )}
  
        {selectionMessage && (
          <div className="dash-map__message" role="alert" style={{ marginBottom: '12px' }}>
            {selectionMessage}
          </div>
        )}
  
        {deliveryOrders.length === 0 && (
          <div className="dash-error" style={{ marginBottom: '12px' }}>
            No active deliveries found.
          </div>
        )}
  
        <div className="delivery-map-frame">
          <MapContainer
            center={defaultCenter}
            zoom={13}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; OpenStreetMap contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
  
            <FitBounds
              userLocation={userLocation}
              orders={deliveryOrders}
              selectedOrder={selectedOrder}
            />
  
            <SelectedOrderController
              selectedOrder={selectedOrder}
              markerRefs={markerRefs}
            />
  
            {userLocation && (
              <Marker position={[userLocation.lat, userLocation.lng]}>
                <Tooltip>Your Location</Tooltip>
                <Popup>
                  <div>
                    <strong>Your Location</strong>
                  </div>
                </Popup>
              </Marker>
            )}
  
            {deliveryOrders.map((o) => (
              <Marker
                key={o.order_id}
                position={[Number(o.latitude), Number(o.longitude)]}
                icon={destinationIcon}
                ref={(marker) => {
                  if (marker) {
                    markerRefs.current[o.order_id] = marker;
                  }
                }}
              >
                <Popup>
                  <div>
                    <div><strong>Order ID:</strong> {o.order_id}</div>
                    <div><strong>Address:</strong> {o.address}</div>
                    <div><strong>Status:</strong> {formatOrderStatus(o.status)}</div>
                    <div><strong>Driver:</strong> {o.driver || 'Unassigned'}</div>
                    <div><strong>ETA:</strong> {o.eta || 'N/A'}</div>
                  </div>
                </Popup>
              </Marker>
            ))}
  
            {drivers
              .filter((d) => d.lat != null && d.lng != null)
              .map((d) => (
                <Marker key={`driver-${d.id}`} position={[d.lat, d.lng]} icon={getDriverIcon(d.status)}>
                  <Popup>
                    <div>
                      <div><strong>{d.name}</strong></div>
                      <div><strong>Status:</strong> {d.status || 'Unknown'}</div>
                      {d.active_order && (
                        <>
                          <div><strong>Order:</strong> {d.active_order.order_id}</div>
                          <div><strong>Destination:</strong> {d.active_order.address}</div>
                          <div><strong>Order Status:</strong> {formatOrderStatus(d.active_order.order_status)}</div>
                        </>
                      )}
                    </div>
                  </Popup>
                </Marker>
              ))}
  
            {drivers
              .filter((d) => d.active_order && d.active_order.latitude != null && d.active_order.longitude != null)
              .map((d, i) => {
                const dest = d.active_order;
                const hasDriverPos = d.lat != null && d.lng != null;
                const color = ROUTE_COLORS[i % ROUTE_COLORS.length];
                const matchingOrder = orders.find((o) => o.order_id === dest.order_id);
                return (
                  <Fragment key={`route-${d.id}`}>
                    <Marker position={[dest.latitude, dest.longitude]} icon={destinationIcon}>
                      <Popup>
                        <div>
                          <div><strong>Order ID:</strong> {dest.order_id}</div>
                          <div><strong>Address:</strong> {dest.address}</div>
                          <div><strong>Status:</strong> {formatOrderStatus(dest.order_status)}</div>
                          <div><strong>Driver:</strong> {d.name}</div>
                          <div><strong>ETA:</strong> {matchingOrder?.eta || 'N/A'}</div>
                        </div>
                      </Popup>
                    </Marker>
                    {hasDriverPos && (
                      <Polyline
                        positions={[[d.lat, d.lng], [dest.latitude, dest.longitude]]}
                        pathOptions={{ color, weight: 4, opacity: 0.8 }}
                      />
                    )}
                  </Fragment>
                );
              })}
            <div className="map-legend">
              <div className="map-legend__title">Legend</div>
              <div><span className="map-legend__dot" style={{ background: '#22c55e' }} />Available Courier</div>
              <div><span className="map-legend__dot" style={{ background: '#f97316' }} />Busy Courier</div>
              <div><span className="map-legend__dot" style={{ background: '#9ca3af' }} />Offline Courier</div>
              <div><span className="map-legend__dot" style={{ background: '#ef4444' }} />Delivery Destination</div>
            </div>
          </MapContainer>
        </div>
      </div>
    );
  }
  