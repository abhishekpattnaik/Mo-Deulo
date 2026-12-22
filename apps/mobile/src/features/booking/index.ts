import { PROFILE_PAGES, ROUTES } from "@/config";
import type { FeatureModule } from "@/core/feature";
import { BookingsPanel } from "./components/BookingsPanel";
import { BookingTodayWidget } from "./components/BookingTodayWidget";
import { syncBookingCatalog } from "./data/sevas";
import { locales } from "./locales";
import { BookingProvider } from "./state/BookingProvider";

export { BookIndexScreen } from "./screens/BookIndexScreen";
export { BookingDetailsScreen } from "./screens/BookingDetailsScreen";
export { CheckoutScreen } from "./screens/CheckoutScreen";
export { ConfirmationScreen } from "./screens/ConfirmationScreen";
export { MyBookingsScreen } from "./screens/MyBookingsScreen";
export { SevaDetailsScreen } from "./screens/SevaDetailsScreen";

export const bookingFeature: FeatureModule = {
  key: "booking",
  locales,
  Provider: BookingProvider,
  quickAction: { labelKey: "booking.book.title", icon: "flower", gradient: "feature_booking", route: ROUTES.book },
  TodayWidget: BookingTodayWidget,
  todayOrder: 30,
  // My Bookings is a tab of Profile, shown to the devotee only.
  segments: [{ host: "profile", key: PROFILE_PAGES[3], labelKey: "booking.list.title", Component: BookingsPanel, icon: "ticket-outline", iconActive: "ticket" }],
  sync: () => syncBookingCatalog(),
};
