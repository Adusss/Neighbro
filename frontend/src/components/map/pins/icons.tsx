import L from "leaflet";

export const icons = {
  event: new L.Icon({
    iconAnchor: [20, 20],
    iconSize: [48, 48],
    iconUrl: "/event-pin.svg",
  }),
  user: new L.Icon({
    iconAnchor: [12, 12],
    iconSize: [48, 48],
    iconUrl: "/user-pin.svg",
  }),
};
