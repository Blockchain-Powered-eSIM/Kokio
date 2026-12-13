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

/**
 * The system link that installs an eSIM in one tap: Apple's on iOS, Google's on Android.
 * Empty when the code lacks its SM-DP+ address or matching ID.
 */
export function directInstallUrl(lpa: string): string {
  const [, address, matchingId] = lpa.split("$");
  if (!address || !matchingId) return "";
  const host = Platform.OS === "ios" ? "esimsetup.apple.com" : "esimsetup.android.com";
  return `https://${host}/esim_qrcode_provisioning?carddata=${lpa}`;
}

export function openInstallation(lpa: string): void {
  router.push({
    pathname: "/(tabs)/installation",
    params: { qrcode: lpa, iccid: "", orderId: "" },
  });
}
