import { useNavigate, useRouter } from "@tanstack/react-router";
import { Marker } from "react-leaflet";
import { icons } from "./icons";

type PinProps = {
  position: { lat: number; lng: number };
  type: "user" | "event";
  children?: React.ReactNode;
  eventId?: string;
};

export function Pin({ position, type, eventId, children }: PinProps) {
  const navigate = useNavigate();
  const router = useRouter();

  const handleClick = () => {
    if (type === "event" && eventId) {
      navigate({
        search: { eventId },
        to: "/map",
      });
      router.invalidate();
    }
    // For user pins, you might want different behavior
    // if (type === "user") { ... }
  };

  // Only add click handler for event pins
  const eventHandlers =
    type === "event" && eventId
      ? {
          click: handleClick,
        }
      : {};

  return (
    <Marker eventHandlers={eventHandlers} icon={icons[type]} position={[position.lat, position.lng]}>
      {children}
    </Marker>
  );
}
