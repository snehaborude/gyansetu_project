import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { FaBook, FaBuilding, FaCrosshairs, FaMapMarkerAlt } from 'react-icons/fa';

// Approximate city-center coordinates ONLY (privacy-safe: never exposes donor home addresses).
const CITY_COORDS = {
  pune: [18.5204, 73.8567],
  mumbai: [19.076, 72.8777],
  nagpur: [21.1458, 79.0882],
  nashik: [19.9975, 73.7898],
  aurangabad: [19.8762, 75.3433],
  'chhatrapati sambhajinagar': [19.8762, 75.3433],
  solapur: [17.6599, 75.9064],
  kolhapur: [16.705, 74.2433],
  satara: [17.6805, 74.0183],
  sangli: [16.8524, 74.5815],
  thane: [19.2183, 72.9781],
  'navi mumbai': [19.033, 73.0297],
  ahmednagar: [19.0948, 74.748],
  ahilyanagar: [19.0948, 74.748],
  amravati: [20.9374, 77.7796],
  jalgaon: [21.0077, 75.5626],
  latur: [18.4088, 76.5604],
  nanded: [19.1383, 77.321],
  akola: [20.7002, 77.0082],
  ratnagiri: [16.9902, 73.312],
  delhi: [28.6139, 77.209],
  'new delhi': [28.6139, 77.209],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  hyderabad: [17.385, 78.4867],
  chennai: [13.0827, 80.2707],
  kolkata: [22.5726, 88.3639],
  ahmedabad: [23.0225, 72.5714],
  jaipur: [26.9124, 75.7873],
  lucknow: [26.8467, 80.9462],
  indore: [22.7196, 75.8577],
  bhopal: [23.2599, 77.4126],
  surat: [21.1702, 72.8311],
  vadodara: [22.3072, 73.1812],
  patna: [25.5941, 85.1376],
  chandigarh: [30.7333, 76.7794],
  kochi: [9.9312, 76.2673],
  goa: [15.4909, 73.8278],
  panaji: [15.4909, 73.8278],
};

function resolveCityCoords(city) {
  if (!city) return null;
  const key = city.trim().toLowerCase();
  if (CITY_COORDS[key]) return CITY_COORDS[key];
  const matched = Object.keys(CITY_COORDS).find((k) => key.includes(k) || k.includes(key));
  return matched ? CITY_COORDS[matched] : null;
}

function haversineKm([lat1, lon1], [lat2, lon2]) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export default function LocationMap({ ngos = [], books = [], categories = [] }) {
  const [showNgos, setShowNgos] = useState(true);
  const [showBooks, setShowBooks] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [referenceCity, setReferenceCity] = useState('');
  const [userCoords, setUserCoords] = useState(null);
  const [geoStatus, setGeoStatus] = useState('');

  const refCoords = useMemo(() => {
    if (userCoords) return userCoords;
    return resolveCityCoords(referenceCity);
  }, [referenceCity, userCoords]);

  const ngoMarkers = useMemo(() => {
    if (!showNgos) return [];
    return ngos
      .map((ngo) => {
        const coords = resolveCityCoords(ngo.city);
        if (!coords) return null;
        return {
          ...ngo,
          coords,
          distanceKm: refCoords ? haversineKm(refCoords, coords) : null,
        };
      })
      .filter(Boolean);
  }, [ngos, showNgos, refCoords]);

  // Group available books by city so we never expose individual donor addresses.
  const bookCityGroups = useMemo(() => {
    if (!showBooks) return [];
    const filtered = selectedCategory
      ? books.filter((b) => String(b.categoryId) === String(selectedCategory))
      : books;

    const groups = new Map();
    filtered.forEach((book) => {
      const city = book.pickupCity?.trim();
      if (!city) return;
      const coords = resolveCityCoords(city);
      if (!coords) return;
      const key = city.toLowerCase();
      if (!groups.has(key)) {
        groups.set(key, {
          city,
          coords,
          books: [],
          totalCopies: 0,
        });
      }
      const g = groups.get(key);
      g.books.push(book);
      g.totalCopies += Number(book.quantity) || 1;
    });

    return Array.from(groups.values()).map((g) => ({
      ...g,
      distanceKm: refCoords ? haversineKm(refCoords, g.coords) : null,
    }));
  }, [books, showBooks, selectedCategory, refCoords]);

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Geolocation is not supported by your browser.');
      return;
    }
    setGeoStatus('Locating...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords([pos.coords.latitude, pos.coords.longitude]);
        setReferenceCity('');
        setGeoStatus('Showing approximate distances from your location.');
      },
      () => {
        setGeoStatus('Location access denied. Select a reference city instead.');
      },
      { timeout: 8000 }
    );
  };

  return (
    <div className="gs-card p-3 p-md-4 mb-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h5 className="fw-bold gs-text-primary mb-1 d-flex align-items-center gap-2">
            <FaMapMarkerAlt className="gs-text-teal" />
            Interactive NGO &amp; Book Donation Map
          </h5>
          <p className="small text-muted mb-0">
            Powered by OpenStreetMap. Markers show approximate city-level areas only to protect donor privacy.
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <div className="form-check form-check-inline mb-0 small">
            <input
              id="toggleNgos"
              type="checkbox"
              className="form-check-input"
              checked={showNgos}
              onChange={(e) => setShowNgos(e.target.checked)}
            />
            <label htmlFor="toggleNgos" className="form-check-label d-inline-flex align-items-center gap-1">
              <span
                className="rounded-circle d-inline-block"
                style={{ width: 9, height: 9, backgroundColor: '#0f2942' }}
              />
              NGOs ({ngoMarkers.length})
            </label>
          </div>
          <div className="form-check form-check-inline mb-0 small">
            <input
              id="toggleBooks"
              type="checkbox"
              className="form-check-input"
              checked={showBooks}
              onChange={(e) => setShowBooks(e.target.checked)}
            />
            <label htmlFor="toggleBooks" className="form-check-label d-inline-flex align-items-center gap-1">
              <span
                className="rounded-circle d-inline-block"
                style={{ width: 9, height: 9, backgroundColor: '#0d9488' }}
              />
              Book Cities ({bookCityGroups.length})
            </label>
          </div>
        </div>
      </div>

      {/* Map Controls */}
      <div className="row g-2 mb-3 align-items-center">
        <div className="col-md-4">
          <select
            className="form-select form-select-sm"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter map books by category"
          >
            <option value="">All Book Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-4">
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Distance from city (e.g., Pune, Mumbai)"
            value={referenceCity}
            onChange={(e) => {
              setReferenceCity(e.target.value);
              setUserCoords(null);
              setGeoStatus('');
            }}
          />
        </div>
        <div className="col-md-4 d-flex gap-2 align-items-center">
          <button
            type="button"
            className="btn gs-btn-outline-navy btn-sm d-inline-flex align-items-center gap-1 flex-shrink-0"
            onClick={handleUseLocation}
          >
            <FaCrosshairs size={12} />
            <span>Near Me</span>
          </button>
          {geoStatus && <span className="small text-muted text-truncate">{geoStatus}</span>}
        </div>
      </div>

      {/* Leaflet Map */}
      <div className="rounded-3 overflow-hidden border" style={{ height: 410 }}>
        <MapContainer
          center={[19.076, 74.85]}
          zoom={6}
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {userCoords && (
            <CircleMarker
              center={userCoords}
              radius={8}
              pathOptions={{ color: '#2563eb', fillColor: '#3b82f6', fillOpacity: 0.85 }}
            >
              <Popup>
                <strong className="small">Your approximate location</strong>
              </Popup>
            </CircleMarker>
          )}

          {ngoMarkers.map((ngo) => (
            <CircleMarker
              key={`ngo-${ngo.id}`}
              center={ngo.coords}
              radius={10}
              pathOptions={{ color: '#0f2942', fillColor: '#0f2942', fillOpacity: 0.78 }}
            >
              <Popup>
                <div style={{ minWidth: 190 }}>
                  <div className="d-flex align-items-center gap-1 fw-bold small mb-1">
                    <FaBuilding size={11} />
                    <span>{ngo.organizationName}</span>
                  </div>
                  <div className="text-muted small mb-1">
                    {ngo.organizationType} &middot; Verified NGO
                  </div>
                  <div className="small mb-1">
                    {[ngo.city, ngo.state].filter(Boolean).join(', ')}
                    {ngo.distanceKm !== null && (
                      <span className="text-muted"> (~{ngo.distanceKm} km away)</span>
                    )}
                  </div>
                  {ngo.description && (
                    <p className="small text-secondary mb-0 mt-1" style={{ lineHeight: 1.35 }}>
                      {ngo.description.slice(0, 110)}
                      {ngo.description.length > 110 ? '...' : ''}
                    </p>
                  )}
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {bookCityGroups.map((group) => (
            <CircleMarker
              key={`book-city-${group.city}`}
              center={[group.coords[0] + 0.04, group.coords[1] + 0.04]}
              radius={Math.min(8 + group.books.length * 1.5, 18)}
              pathOptions={{ color: '#0f766e', fillColor: '#0d9488', fillOpacity: 0.72 }}
            >
              <Popup>
                <div style={{ minWidth: 205 }}>
                  <div className="d-flex align-items-center gap-1 fw-bold small mb-1">
                    <FaBook size={11} />
                    <span>{group.city} — {group.totalCopies} cop{group.totalCopies === 1 ? 'y' : 'ies'}</span>
                  </div>
                  {group.distanceKm !== null && (
                    <div className="small text-muted mb-1">
                      Approx. ~{group.distanceKm} km away
                    </div>
                  )}
                  <ul className="list-unstyled small mb-2">
                    {group.books.slice(0, 4).map((b) => (
                      <li key={b.id} className="text-truncate">
                        &bull; {b.title}
                      </li>
                    ))}
                    {group.books.length > 4 && (
                      <li className="text-muted">+{group.books.length - 4} more listing(s)</li>
                    )}
                  </ul>
                  <Link
                    to={`/explore-books?city=${encodeURIComponent(group.city)}`}
                    className="btn gs-btn-accent btn-sm w-100 py-1"
                  >
                    Explore Books in {group.city}
                  </Link>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>

      {ngoMarkers.length === 0 && bookCityGroups.length === 0 && (
        <p className="small text-muted text-center mt-2 mb-0">
          No mapped NGOs or book cities matched the current filter. Try resetting filters or adding books/NGOs in major cities.
        </p>
      )}
    </div>
  );
}
