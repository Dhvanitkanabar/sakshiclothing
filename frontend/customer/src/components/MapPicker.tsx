import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { API_URL } from '../lib/api';
import { MapPin, Check, Hand } from 'lucide-react';

// Fix for default marker icons in React Leaflet with Vite
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

interface MapPickerProps {
  initialCoords?: { lat: number; lng: number } | null;
  onLocationSelect: (addressData: {
    address: string;
    city: string;
    state: string;
    zip: string;
    country: string;
    coordinates?: { lat: number; lng: number };
  }) => void;
}

// Center default: Surat Atelier [21.1702, 72.8311]
const DEFAULT_CENTER = { lat: 21.1702, lng: 72.8311 };

// Production tile URL (CARTO Voyager by default; overridable via VITE_MAP_TILE_URL for MapTiler/private tile CDNs)
const TILE_URL =
  import.meta.env.VITE_MAP_TILE_URL ||
  'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

const MapRecenterController: React.FC<{ center: { lat: number; lng: number } }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.flyTo([center.lat, center.lng], 13, { duration: 0.6 });
  }, [center.lat, center.lng, map]);
  return null;
};

const LocationMarker = ({
  position,
  setPosition,
  onLocationSelect,
  isActive
}: {
  position: L.LatLng | null;
  setPosition: (pos: L.LatLng) => void;
  onLocationSelect: any;
  isActive: boolean;
}) => {
  const map = useMap();

  useMapEvents({
    click(e) {
      if (!isActive) return;
      setPosition(e.latlng);
      map.flyTo(e.latlng, Math.max(map.getZoom(), 15));
      fetchAddressViaBackendProxy(e.latlng.lat, e.latlng.lng);
    },
  });

  const fetchAddressViaBackendProxy = async (lat: number, lng: number) => {
    try {
      const response = await fetch(`${API_URL}/addresses/reverse-geocode?lat=${lat}&lng=${lng}`);
      const result = await response.json();

      if (result && result.data) {
        onLocationSelect({
          address: result.data.address || '',
          city: result.data.city || '',
          state: result.data.state || '',
          zip: result.data.zip || '',
          country: result.data.country || 'India',
          coordinates: { lat, lng }
        });
      }
    } catch (error) {
      console.warn('[MapPicker] Reverse geocoding fallback notice:', error);
    }
  };

  return position === null ? null : (
    <Marker
      position={position}
      draggable={isActive}
      eventHandlers={{
        dragend: (e) => {
          const marker = e.target;
          const pos = marker.getLatLng();
          setPosition(pos);
          fetchAddressViaBackendProxy(pos.lat, pos.lng);
        }
      }}
    />
  );
};

export const MapPicker: React.FC<MapPickerProps> = ({ initialCoords, onLocationSelect }) => {
  const [position, setPosition] = useState<L.LatLng | null>(
    initialCoords ? new L.LatLng(initialCoords.lat, initialCoords.lng) : null
  );
  const [isActive, setIsActive] = useState(false);

  const centerCoords = initialCoords || DEFAULT_CENTER;

  useEffect(() => {
    if (initialCoords && (!position || position.lat !== initialCoords.lat || position.lng !== initialCoords.lng)) {
      setPosition(new L.LatLng(initialCoords.lat, initialCoords.lng));
    }
  }, [initialCoords]);

  return (
    <div className="w-full h-[210px] rounded-2xl overflow-hidden shadow-xs border border-[#E8E5DF] z-0 relative group">
      <MapContainer
        center={centerCoords}
        zoom={position ? 15 : 12}
        scrollWheelZoom={false}
        dragging={isActive}
        touchZoom={isActive}
        doubleClickZoom={isActive}
        style={{ height: '100%', width: '100%', zIndex: 0 }}
      >
        <MapRecenterController center={centerCoords} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>'
          url={TILE_URL}
        />
        <LocationMarker
          position={position}
          setPosition={setPosition}
          onLocationSelect={onLocationSelect}
          isActive={isActive}
        />
      </MapContainer>

      {/* Tap-to-Activate Scroll Shield */}
      {!isActive ? (
        <button
          type="button"
          onClick={() => setIsActive(true)}
          className="absolute inset-0 z-[400] bg-black/30 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-white p-4 transition-all hover:bg-black/40"
        >
          <div className="flex items-center gap-2 bg-[#1A1A1A]/90 border border-white/20 px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-lg">
            <Hand size={14} className="text-[#C6A15B]" />
            <span>Tap to adjust pin location</span>
          </div>
          <span className="text-[10px] text-white/80">Page scrolling is preserved until tapped</span>
        </button>
      ) : (
        <div className="absolute top-2.5 right-2.5 z-[400] flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsActive(false)}
            className="flex items-center gap-1.5 bg-[#7B1E2B] hover:bg-[#621721] text-white px-3 py-1.5 rounded-full text-xs font-semibold shadow-md active:scale-95 transition-all"
          >
            <Check size={13} />
            <span>Lock Pin</span>
          </button>
        </div>
      )}

      {isActive && (
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-[400] bg-black/80 backdrop-blur px-3 py-1 rounded-full text-[10px] text-white font-medium shadow pointer-events-none flex items-center gap-1.5">
          <MapPin size={11} className="text-[#C6A15B]" />
          <span>Tap anywhere on the map or drag pin</span>
        </div>
      )}
    </div>
  );
};

export default MapPicker;
