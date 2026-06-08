import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MapContainer, TileLayer } from "react-leaflet";
import type { AppEvent, EventCategory } from "@/types/event";
import EventDetails from "../EventDetails";
import Overlay from "../Overlay";
import { EventsLayer } from "./EventsLayer";
import { MapCenter } from "./MapCenter";
import { Pin } from "./pins/Pin";
import { RadiusCircle } from "./RadiusCircle";

const DEFAULT_CENTER = {
  lat: 30.2931,
  lng: 14.0814,
};

interface MapViewProps {
  event?: AppEvent;
  categories: EventCategory[];
}

export function MapView({ event, categories }: MapViewProps) {
  const [userLocation, setUserLocation] = useState<null | { lat: number; lng: number }>(null);
  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);
  const [localIsOpen, setLocalIsOpen] = useState(!!event);

  const navigate = useNavigate();
  const router = useRouter();
  const [geoError, setGeoError] = useState(false);

  const radiusKm = 20;
  useEffect(() => {
    if (event) {
      setLocalIsOpen(true);
    } else {
      setLocalIsOpen(false);
    }
  }, [event]);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const location_geo = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserLocation(location_geo);
        setMapCenter(location_geo);
      },
      () => {
        setGeoError(true);
        // Only set user location if devoloping
        // real users need to enable geolocation
        if (import.meta.env.DEV) {
          setUserLocation(DEFAULT_CENTER);
        }
      },
    );
  }, []);

  const handleClose = async () => {
    setLocalIsOpen(false);
    // Navigate to map without eventId
    await navigate({ to: "/map" });
    // Force the route to refresh and clear the event data
    router.invalidate();
  };

  //TODO: if redirect from my events page, center map on that events id

  return (
    <MapContainer center={[mapCenter.lat, mapCenter.lng]} style={{ height: "100vh" }} zoom={13}>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <MapCenter center={mapCenter} />
      {geoError && (
        <div className="p-3">
          <div className="absolute inset-x-3 top-4 z-6767 rounded-4xl border-4 border-transparent bg-neighbro-radial-white px-6 py-4 text-center text-black text-lg shadow">
            Geolocation is turned off or not available for this browser. Please enable location services from your
            browsers settings menu to use this application.
          </div>
        </div>
      )}
      {userLocation && <Pin position={userLocation} type="user" />}
      {userLocation && <RadiusCircle center={mapCenter} radiusKm={radiusKm} />}
      {userLocation && <EventsLayer center={mapCenter} radiusKm={radiusKm} />}
      {event && (
        <Overlay initialVisiblePercentage={120} isOpen={localIsOpen} onClose={handleClose}>
          <EventDetails
            categories={categories}
            event={event}
            userLocation={{ lat: userLocation?.lat ?? 0, lon: userLocation?.lng ?? 0 }}
          />
        </Overlay>
      )}
    </MapContainer>
  );
}
