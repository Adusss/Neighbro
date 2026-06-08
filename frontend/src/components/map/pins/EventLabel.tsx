import { Tooltip } from "react-leaflet";

type EventLabelProps = {
  title: string;
};

export function EventLabel({ title }: EventLabelProps) {
  return (
    <Tooltip className="event-tooltip" direction="top" offset={[0, -15]} permanent>
      <div className="flex items-center gap-1">
        <span>{title}</span>
      </div>
    </Tooltip>
  );
}
