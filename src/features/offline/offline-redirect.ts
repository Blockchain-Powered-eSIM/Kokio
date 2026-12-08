import type { Href } from "expo-router";
import { ROUTE_NAMES } from "@/lib/constants/routes";

let skipNextOfflineRedirect = false;

export function setSkipNextOfflineRedirect(value: boolean): void {
  skipNextOfflineRedirect = value;
}

export function getSkipNextOfflineRedirect(): boolean {
  return skipNextOfflineRedirect;
}

// usePathname() returns "/offline" while ROUTE_NAMES.OFFLINE is "offline".
export function isOfflinePath(pathname: string | null | undefined): boolean {
  return !!pathname && pathname.replace(/^\//, "") === ROUTE_NAMES.OFFLINE;
}

interface OfflineExitRouter {
  canGoBack: () => boolean;
  back: () => void;
  replace: (href: Href) => void;
}

let exitLatched = false;

// The NetInfo listener and the screen's own buttons can both try to leave in
// the same tick, and pathname lags the dispatch, so a second back() would pop
// the screen the user was returned to.
export function leaveOfflineScreen(router: OfflineExitRouter): void {
  if (exitLatched) return;
  exitLatched = true;
  setTimeout(() => {
    exitLatched = false;
  }, 800);

  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/");
  }
}
