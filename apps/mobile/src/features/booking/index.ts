import { ROUTES } from "@/config";
import type { FeatureModule } from "@/core/feature";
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
  sync: () => syncBookingCatalog(),
};
