import { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents
} from 'react-leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow
});

const defaultCenter = [20.5937, 78.9629];

function RecenterMap({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.setView(position, 13);
    }
  }, [map, position]);

  return null;
}

function MarkerWithClick({ position, onPick }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    }
  });

  return position ? <Marker position={position} /> : null;
}

async function reverseGeocode(latitude, longitude) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
    );
    if (!response.ok) return '';
    const data = await response.json();
    return data.display_name || '';
  } catch {
    return '';
  }
}

async function searchLocation(query) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}&limit=1`
    );
    if (!response.ok) return null;
    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) return null;

    return {
      latitude: Number(data[0].lat),
      longitude: Number(data[0].lon),
      location: data[0].display_name || query
    };
  } catch {
    return null;
  }
}

export default function MapLocationPicker({
  location,
  latitude,
  longitude,
  onChange
}) {
  const [query, setQuery] = useState(location || '');
  const [isSearching, setIsSearching] = useState(false);
  const [localMessage, setLocalMessage] = useState('');

  useEffect(() => {
    setQuery(location || '');
  }, [location]);

  const position = useMemo(() => {
    if (latitude === undefined || longitude === undefined || latitude === '' || longitude === '') {
      return null;
    }
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return null;
    }
    return [lat, lng];
  }, [latitude, longitude]);

  async function handlePick(lat, lng) {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));
    const resolvedName = await reverseGeocode(roundedLat, roundedLng);

    onChange({
      location: resolvedName || location || `${roundedLat}, ${roundedLng}`,
      latitude: String(roundedLat),
      longitude: String(roundedLng)
    });
    if (resolvedName) {
      setQuery(resolvedName);
    }
  }

  async function handleSearch() {
    if (!query.trim()) {
      setLocalMessage('Type a place name to search.');
      return;
    }

    setIsSearching(true);
    setLocalMessage('');

    const result = await searchLocation(query.trim());
    setIsSearching(false);

    if (!result) {
      setLocalMessage('Location not found. Try a more specific place.');
      return;
    }

    onChange({
      location: result.location,
      latitude: String(result.latitude),
      longitude: String(result.longitude)
    });
    setQuery(result.location);
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setLocalMessage('Geolocation is not supported in this browser.');
      return;
    }

    setLocalMessage('Fetching current location...');
    navigator.geolocation.getCurrentPosition(
      async (positionData) => {
        await handlePick(positionData.coords.latitude, positionData.coords.longitude);
        setLocalMessage('Current location selected.');
      },
      () => {
        setLocalMessage('Unable to access current location. Please allow location permission.');
      }
    );
  }

  return (
    <div className="d-grid gap-2">
      <label className="form-label mb-0">Pick location on map</label>
      <div className="d-flex gap-2">
        <input
          className="form-control"
          placeholder="Search city, area or stadium"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button
          type="button"
          className="btn btn-outline-primary"
          onClick={handleSearch}
          disabled={isSearching}
        >
          {isSearching ? 'Searching...' : 'Search'}
        </button>
        <button
          type="button"
          className="btn btn-outline-dark"
          onClick={handleUseCurrentLocation}
        >
          Use My Location
        </button>
      </div>

      <MapContainer
        center={position || defaultCenter}
        zoom={position ? 13 : 5}
        style={{ height: '280px', width: '100%', borderRadius: '0.5rem', overflow: 'hidden' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <RecenterMap position={position} />
        <MarkerWithClick position={position} onPick={handlePick} />
      </MapContainer>

      <small className="text-secondary">
        Click on map to set exact location.
      </small>
      {!!location && <small className="text-secondary">Selected: {location}</small>}
      {!!localMessage && <small className="text-secondary">{localMessage}</small>}
    </div>
  );
}