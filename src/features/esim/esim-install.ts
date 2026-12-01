import { Platform } from "react-native";
import { router } from "expo-router";
import type { ESimDocument } from "@/lib/api/bff/esim";

/**
 * The eSIM's activation code, LPA:1$<smdpAddress>$<matchingId>. The pair on the live eSIM document
 * comes first; the stored QR code is the fallback.
 */
export function buildLpa(doc: ESimDocument): string | null {
  if (doc.smdpAddress && doc.matchingId) {
    return `LPA:1$${doc.smdpAddress}$${doc.matchingId}`;
  }
  return doc.installationDetails?.qrcode ?? null;
}

/** Apple's link that installs an eSIM directly. */
export function appleInstallUrl(lpa: string): string {
  return `https://esimsetup.apple.com/esim_qrcode_provisioning?carddata=${lpa}`;
}

export function openInstallation(lpa: string): void {
  const parts = lpa.split("$");
  const appleInstallationUrl = parts[1] && parts[2] ? appleInstallUrl(lpa) : "";
  router.push({
    pathname: "/(tabs)/installation",
    params: {
      qrcode: lpa,
      appleInstallationUrl,
      iccid: "",
      orderId: "",
      // Android has no direct install, so land on the QR tab.
      ...(Platform.OS === "android" ? { tab: "QR" } : {}),
    },
  });
}
