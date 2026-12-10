// iOS and Android only: Stripe's React Native SDK has no web build (see providers/stripe-provider.tsx).
export { usePaymentSheet as useStripePaymentSheet } from "@stripe/stripe-react-native";
