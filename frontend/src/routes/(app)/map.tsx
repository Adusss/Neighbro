import { createFileRoute } from "@tanstack/react-router";
import { fetchCategories } from "@/api/categories";
import { fetchEventById } from "@/api/events";
import { MapView } from "@/components/map/MapView";
import type { EventCategory } from "@/types/event";

interface MapSearchParams {
  eventId: string | undefined;
}

interface MapLoaderData {
  event: Awaited<ReturnType<typeof fetchEventById>> | undefined;
  categories: EventCategory[];
}

export const Route = createFileRoute("/(app)/map")({
  component: MapPage,

  errorComponent: ({ error }) => (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center">
        <h2 className="font-semibold text-red-600 text-xl">Error Loading Map</h2>
        <p className="mt-2 text-gray-600">{error.message}</p>
      </div>
    </div>
  ),

  loader: async ({ context, deps: { eventId } }): Promise<MapLoaderData> => {
    const { queryClient, token } = context;

    // Fetch categories
    const categoriesData = await queryClient.ensureQueryData({
      queryFn: () => fetchCategories(token),
      queryKey: ["categories"],
    });

    // If eventId is provided, fetch the event data
    if (eventId) {
      const event = await queryClient.ensureQueryData({
        queryFn: () => fetchEventById(eventId),
        queryKey: ["events", eventId],
        staleTime: 5 * 60 * 1000,
      });
      return { categories: categoriesData.data, event };
    }

    // No eventId provided - return categories only
    return { categories: categoriesData.data, event: undefined };
  },

  loaderDeps: ({ search }: { search: MapSearchParams }) => ({ eventId: search.eventId }),

  pendingComponent: () => (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-gray-900 border-b-2"></div>
        <p className="mt-4 text-gray-600">Loading map...</p>
      </div>
    </div>
  ),

  validateSearch: (search: Record<string, unknown>): MapSearchParams => {
    return {
      eventId: typeof search["eventId"] === "string" ? search["eventId"] : undefined,
    };
  },
});

function MapPage() {
  const { event, categories } = Route.useLoaderData();

  return (
    <div className="fixed inset-0">
      <MapView categories={categories} event={event} />
    </div>
  );
}
