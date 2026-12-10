import _includes from "lodash/includes";
import { router } from "expo-router";
import type { NavigationProp, NavigationState, ParamListBase, PartialState } from "expo-router/react-navigation";

import { CONTACT_SUPPORT_VIEW, TAB_BAR_ENABLED_ROUTES } from "@/lib/constants/routes";

type AnyNavigationState = NavigationState | PartialState<NavigationState> | undefined;

/**
 * Navigation object that can listen for "tabPress". The event comes from the
 * bottom Tabs navigator, which the generic useNavigation() type does not know about.
 */
export type TabPressNavigation = NavigationProp<
  ParamListBase,
  string,
  string | undefined,
  NavigationState,
  object,
  { tabPress: { data: undefined; canPreventDefault: true } }
>;

/** Reads a string param inside a screen's `options` function, where the route's params are untyped. */
export function routeParam(route: { params?: object }, key: string): string | undefined {
  const value = (route.params as Record<string, unknown> | undefined)?.[key];
  return typeof value === "string" ? value : undefined;
}

/** Opens Settings on its Contact Support view. */
export const openContactSupport = (): void =>
  router.navigate({ pathname: "/(tabs)/settings", params: { view: CONTACT_SUPPORT_VIEW } });

export const getRouteName = (navigationState: AnyNavigationState): string | undefined => {
  const currentRouteData = navigationState?.routes[(navigationState as NavigationState)?.index ?? 0];

  if (currentRouteData?.state) {
    return `${currentRouteData?.name || ""}/${getRouteName(currentRouteData.state as AnyNavigationState)}`;
  }

  return currentRouteData?.name;
};

export const getIsTabBarVisible = (routeName: string | undefined): boolean =>
  _includes(TAB_BAR_ENABLED_ROUTES, routeName);

export const getRouteNameFromSegments = (segments: readonly string[]): string | undefined => {
  if (segments[0] !== "(tabs)") return undefined;
  return segments.slice(1).join("/") || "index";
};
