// Stripe's React Native SDK has no web build. The app targets iOS and Android only; adding web
// again would need a web version of this file, as before 2026-07.
import React, { ReactElement } from "react";
import { StripeProvider } from "@stripe/stripe-react-native";
import { Config } from "@/lib/config";

type Props = {
  children: ReactElement | ReactElement[];
};

export function KokioStripeProvider({ children }: Props) {
  return (
    <StripeProvider
      publishableKey={Config.STRIPE_PUBLISHABLE_KEY ?? ""}
      merchantIdentifier={Config.STRIPE_MERCHANT_IDENTIFIER ?? ""}
      urlScheme={"kokio"}
    >
      {children}
    </StripeProvider>
  );
}
