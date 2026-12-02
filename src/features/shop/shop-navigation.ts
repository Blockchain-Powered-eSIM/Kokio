import { router } from "expo-router";

export const navigateToESIMsByRegion = (region: string) => (): void => {
  router.navigate(`/region/${region}`);
};

export const navigateToESIMsByCountry = (country: string) => (): void => {
  router.push(`/country/${country}`);
};

/** Opens a country's or region's plans from outside the shop, with the shop under them so back leads there. */
export function openPlansFromOutsideShop(code: string, isCountry: boolean): void {
  router.navigate("/(tabs)/(shop)");
  (isCountry ? navigateToESIMsByCountry : navigateToESIMsByRegion)(code)();
}
