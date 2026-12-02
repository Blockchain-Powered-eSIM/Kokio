import type { JSX } from "react";
import { Platform, type StyleProp, type ViewStyle } from "react-native";
import { RadioButtonProps } from "react-native-radio-buttons-group";

import { RADIO_KEYS } from "@/lib/constants/app";
import type { DeviceWalletPaymentAsset } from "@/lib/constants/app";
import type { Palette } from "@/theme/colors";

import { ApplePay, CreditCard, ESimWallet, ExternalWallet, ExternalWalletBrowser } from "./components/payment-option-labels";

export const createRadioButtons = (
  selectedId: string | undefined,
  buttonStyles: StyleProp<ViewStyle> = {},
  colors: Palette,
  deviceWalletAsset: DeviceWalletPaymentAsset,
  onOpenTokenPicker: () => void,
): RadioButtonProps[] => {
  const radioButtonComponents: Record<string, JSX.Element> = {
    [RADIO_KEYS.E_SIM_WALLET]: (
      <ESimWallet
        selectedSymbol={deviceWalletAsset}
        onOpenTokenPicker={onOpenTokenPicker}
      />
    ),
    [RADIO_KEYS.CREDIT_CARD]: <CreditCard />,
    [RADIO_KEYS.APPLE_PAY]: <ApplePay />,
    //@ts-expect-error EXTERNAL_WALLET is intentionally disabled as a radio key for now
    [RADIO_KEYS.EXTERNAL_WALLET]: <ExternalWallet />,
    [RADIO_KEYS.EXTERNAL_WALLET_BROWSER]: <ExternalWalletBrowser />,
  };

  return Object.keys(RADIO_KEYS)
    .filter((key) => !(key === RADIO_KEYS.APPLE_PAY && Platform.OS !== "ios"))
    .map((key) => ({
      id: key,
      label: radioButtonComponents[key],
      value: key,
      borderColor: colors.mutedForeground,
      color: colors.secondary,
      containerStyle: [
        buttonStyles,
        selectedId === key && { backgroundColor: colors.inputBackground },
      ],
    }));
};
