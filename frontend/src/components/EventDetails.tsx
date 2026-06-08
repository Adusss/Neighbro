import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { deleteEvent, fetchEventById } from "@/api/events"; // Add this import
import { fetchMe } from "@/api/me";
import { joinEvent, leaveEvent } from "@/api/participants";
import { fetchUserById } from "@/api/users";
import useAuthStore from "@/stores/authStore";
import type { AppEvent, EventCategory } from "@/types/event";
import { formatDistanceAway, formatEventTime } from "@/utils/formatters";
import chatIcon from "/chatIcon.svg";
import deleteIcon from "/delete.svg";
import editIcon from "/edit.svg";
import notComingIcon from "/notComing.svg";
import Button from "./Button";
import { CategoryIcon } from "./CategoryIcon";
import ProfileImage from "./ProfileImage";
import SelectableTag from "./SelectableTag";

const EventDetails = ({
  event: initialEvent,
  userLocation,
  categories,
}: {
  event: AppEvent;
  userLocation: { lat: number; lon: number };
  categories: EventCategory[];
}) => {
  const [event, setEvent] = useState<AppEvent>(initialEvent); // Add local state
  const categorySlug = categories.find((category) => category.id === event.categories[0])?.slug ?? "sports-event";
  const token = useAuthStore.getState().token;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Function to refetch the event
  const refetchEvent = async () => {
    if (!token) return;
    try {
      const freshEvent = await fetchEventById(event.id);
      setEvent(freshEvent);
    } catch (error) {
      console.error("Failed to refetch event:", error);
    }
  };

  const { data: currentUser } = useQuery({
    enabled: !!token,
    queryFn: () => {
      if (!token) {
        throw new Error("Authentication required");
      }
      return fetchMe(token);
    },
    queryKey: ["user", "me"],
  });

  const participantQueries = useQueries({
    queries: (event?.participants || []).map((userId) => ({
      enabled: !!token && !!userId,
      queryFn: () => {
        if (!token) {
          throw new Error("Authentication required");
        }
        return fetchUserById(userId, token);
      },
      queryKey: ["user", userId],
      retry: 1,
    })),
  });

  const participants = participantQueries.filter((query) => query.isSuccess).map((query) => query.data);

  const handleJoin = async () => {
    try {
      await joinEvent(event.id);
      await refetchEvent(); // Refetch the event
      // Also invalidate queries to keep everything in sync
      await queryClient.invalidateQueries({ queryKey: ["events"] });
    } catch (error) {
      console.error("Failed to join event:", error);
    }
  };

  const handleLeave = async () => {
    try {
      await leaveEvent(event.id);
      await refetchEvent(); // Refetch the event
      // Also invalidate queries to keep everything in sync
      await queryClient.invalidateQueries({ queryKey: ["events"] });
    } catch (error) {
      console.error("Failed to leave event:", error);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteEvent(event.id);
      // Force a complete page refresh
      window.location.replace("/map");
    } catch (error) {
      console.error("Failed to delete event:", error);
    }
  };
  return (
    <div className="min-h-80">
      <div className="flex items-start justify-between">
        <h1 className="max-w-[80%] truncate pt-1 font-bold text-2xl">
          {event.name ? event.name.charAt(0).toUpperCase() + event.name.slice(1) : ""}
        </h1>
        <CategoryIcon categorySlug={categorySlug} className="h-12 w-12" />
      </div>
      <div className="flex items-start justify-between">
        <div className="min-w-0 pt-1">
          <p className="truncate text-sm">
            Address: <span className="italic underline">{event.address}</span>
          </p>
          <p className="text-sm">{formatEventTime(event.startTime)}</p>
        </div>
        <p className="text-end font-medium text-xl">
          {formatDistanceAway(userLocation, { lat: event.latitude, lon: event.longitude })}{" "}
        </p>
      </div>

      <div className="flex shrink-0 gap-3 overflow-scroll py-2.5">
        {event.categories.map((categoryId) => {
          const category = categories.find((cat) => cat.id === categoryId);
          if (!category) return null;
          return <SelectableTag checked key={category.id} readOnly text={category.name} />;
        })}
      </div>

      <h5 className="font-semibold text-xl">Description</h5>
      <p className="text-sm">{event.description}</p>
      <p className="mt-4 text-xl">{event.participantCount} Coming</p>

      <div className="flex flex-wrap gap-4">
        {participants.map((participant) => (
          <div className="flex flex-col items-center" key={participant.username}>
            <ProfileImage
              avatarId={participant?.avatarId === null ? undefined : participant?.avatarId}
              className="mx-auto"
              ownerName={participant?.username ?? "User"}
              size={70}
            />
            <p className="my-0 py-0 text-center text-sm italic">{participant?.displayName}</p>
            <p className="my-0 whitespace-nowrap py-0 text-center text-sm">@{participant?.username}</p>
          </div>
        ))}
      </div>

      {currentUser &&
        (currentUser.id === event.ownerId ? (
          <div className="mx-auto mt-4 flex max-w-2/3 justify-center gap-1">
            <Button className="flex flex-col items-center gap-1" onClick={handleDelete}>
              <img alt="delete event" className="h-8 w-8" src={deleteIcon} /> <p>Delete</p>
            </Button>
            <Button className="flex flex-col items-center gap-1">
              <img alt="edit event" className="h-8 w-8" src={editIcon} /> <p>Edit</p>
            </Button>
            <Button className="flex flex-col items-center gap-1" onClick={async () => await navigate({ to: "/map" })}>
              <img alt="event chat" className="h-8 w-8" src={chatIcon} /> <p>Chat</p>
            </Button>
          </div>
        ) : event.participants?.includes(currentUser.id) ? (
          <div className="mx-auto mt-4 flex max-w-2/3 justify-center gap-1">
            <Button className="flex flex-col items-center gap-1" onClick={handleLeave}>
              <img alt="leave event" className="h-8 w-8" src={notComingIcon} /> <p>Not Coming</p>
            </Button>
            <Button className="flex flex-col items-center gap-1" onClick={async () => await navigate({ to: "/map" })}>
              <img alt="event chat" className="h-8 w-8" src={chatIcon} /> <p>Chat</p>
            </Button>
          </div>
        ) : (
          <Button className="mt-4" onClick={handleJoin} variant="secondary">
            I'm coming!
          </Button>
        ))}
    </div>
  );
};

export default EventDetails;
