import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { createPortal } from "react-dom";
import { type SubmitHandler, useForm } from "react-hook-form";
import { createEvent } from "@/api/events";
import { AddressPicker, type PickedLocation } from "@/components/AddressPicker";
import { CancelButton } from "@/components/CancelButton";
import { CreateButton } from "@/components/CreateButton";
import { Input } from "@/components/Input";
import { Textarea } from "@/components/textarea";
import type { AppEvent, EventCategory } from "@/types/event";
import Overlay from "./Overlay";
import SelectableTag from "./SelectableTag";

type Inputs = {
  name: string;
  description: string;
  startTime: Date;
  endTime: Date;
  categories: EventCategory["id"][];
};

export default function CreateEventForm({ categories }: { categories: EventCategory[] }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Inputs>();

  const [address, setAddress] = useState<PickedLocation | null>(null);
  const [addressError, setAddressError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [eventSaved, setEventSaved] = useState(false);
  const navigate = useNavigate();

  const createEventMutation = useMutation<
    AppEvent,
    Error,
    Omit<AppEvent, "id" | "ownerId" | "participants" | "participantCount">
  >({
    mutationFn: (data) => createEvent(data),
    onError: (error) => {
      console.error(error);
    },
    onSuccess: () => {
      setEventSaved(true);
      setTimeout(() => {
        navigate({ to: "/map" });
      }, 2000); // 2000ms = 2 seconds delay
    },
  });

  const onSubmit: SubmitHandler<Inputs> = async (data) => {
    setIsLoading(true);
    if (address === null) {
      setAddressError(true);
      return;
    }
    setAddressError(false);

    if (import.meta.env.DEV) {
      console.log(data);
    }

    const eventData: Omit<AppEvent, "id" | "ownerId" | "participants" | "participantCount"> = {
      ...data,
      address: address.address,
      latitude: address.lat,
      longitude: address.lng,
    };
    createEventMutation.mutate(eventData);
    setIsLoading(false);
  };

  return (
    <div data-create-event="">
      <Overlay initialVisiblePercentage={50} isForm={true} isOpen onClose={() => navigate({ to: "/map" })}>
        <form
          className="pointer-events-auto grid content-start justify-items-center gap-4 pt-3 text-center font-500 text-2xl"
          id="create-event-form"
          onSubmit={handleSubmit(onSubmit)}
        >
          <h2 className="font-medium text-3xl text-black">Create Event</h2>
          <Input
            placeholder="Title"
            {...register("name", { required: true })}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          />
          {errors.name && <p className="text-red-900 text-sm">Name is required</p>}

          <AddressPicker onChange={setAddress} value={address} />
          {addressError && <p className="text-red-900 text-sm">Address is required</p>}

          <Textarea
            placeholder="Description"
            {...register("description", { maxLength: 500, required: true })}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          />
          {errors.description && <p className="text-red-900 text-sm">Description is required</p>}

          <label className="flex flex-col gap-5 text-[20px] text-black">
            Start date and time?{" "}
            <Input
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              placeholder="Start Time"
              type="datetime-local"
              {...register("startTime", { required: true })}
            />
          </label>

          {errors.startTime && <p className="text-red-900 text-sm">Start Time is required</p>}

          <label className="flex flex-col gap-5 text-[20px] text-black text-sm">
            End date and time?{" "}
            <Input
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              placeholder="End Time"
              type="datetime-local"
              {...register("endTime", { required: true })}
            />
          </label>

          {errors.endTime && <p className="text-red-900 text-sm">End Time is required</p>}

          {createEventMutation.error && <p className="text-red-900 text-sm">{createEventMutation.error.message}</p>}

          <fieldset className="contents">
            <legend className="font-medium text-[28px] text-black italic">Tags</legend>
            <div className="flex shrink-0 flex-wrap justify-center gap-3.75 py-2.5">
              {categories.map((category) => (
                <SelectableTag key={category.id} text={category.name} value={category.id} {...register("categories")} />
              ))}
            </div>
          </fieldset>
        </form>
      </Overlay>
      {createPortal(
        <div className="fixed right-0 bottom-5 left-0 z-2000 flex justify-center gap-2 p-2">
          <Link to="/map">
            <CancelButton type="button">Cancel</CancelButton>
          </Link>
          <CreateButton form="create-event-form" type="submit">
            {isLoading ? "Loading..." : "Create"}
          </CreateButton>
        </div>,
        document.body,
      )}{" "}
      {createPortal(
        eventSaved && (
          <div className="p-3">
            <div className="absolute inset-x-3 top-4 z-6767 rounded-4xl border-4 border-transparent bg-neighbro-radial-white px-6 py-4 text-center text-black text-lg shadow">
              Event saved successfully!
            </div>
          </div>
        ),
        document.body,
      )}{" "}
    </div>
  );
}
