import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import SplashScreen from "@/components/SplashScreen";
import useAuthStore from "@/stores/authStore";
import type { AppEvent } from "@/types/event";

interface RouterContext {
  queryClient: QueryClient;
  event?: AppEvent;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  beforeLoad: () => {
    const { token } = useAuthStore.getState();
    return { token };
  },
  component: RootComponent,
  loader: async () => {
    await new Promise((resolve) => setTimeout(resolve, 2500));
  },
  notFoundComponent: NotFoundComponent,
  pendingComponent: SplashScreen,
});

function RootComponent() {
  return <Outlet />;
}

// Can be moved to a component file later if we want
function NotFoundComponent() {
  return <div>Error: 404 Not Found</div>;
}
