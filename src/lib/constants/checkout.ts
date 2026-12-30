import type { ComponentProps } from "react";
import type Ionicons from "@expo/vector-icons/Ionicons";

export const PLAN_TYPES = {
  DATA: "DATA",
  DATA_CALLS_SMS: "DATA_CALLS_SMS",
} as const;

export type PlanType = (typeof PLAN_TYPES)[keyof typeof PLAN_TYPES];

export const PLAN_TYPE_LABELS: Record<PlanType, string> = {
  [PLAN_TYPES.DATA]: "Data",
  [PLAN_TYPES.DATA_CALLS_SMS]: "Data+Calls+SMS",
};

type NetworkCoverage = {
  networks?: { name: string }[];
};

type EsimExtraDetail = {
  iconName: ComponentProps<typeof Ionicons>["name"];
  key: string;
  label: string;
  // `any`: each row reads a different field by name (`key`), so its type is only known per row.
  formatter: (value: any) => string;
  isFlexColumn?: boolean;
  dataContainerStyles?: object;
};

export const ESIM_EXTRA_DETAILS: EsimExtraDetail[] = [
  {
    iconName: "pricetag-outline",
    key: "planType",
    label: "Plan Type",
    formatter: (value: string) => PLAN_TYPE_LABELS[value as PlanType] || value,
  },
  {
    iconName: "add-circle-outline",
    key: "isTopupAvailable",
    label: "Top-Up Options",
    formatter: (value: boolean) => (value ? "Available" : "Not Available"),
  },
  {
    iconName: "cellular-outline",
    key: "countryWiseNetworkCoverages",
    label: "Coverage",
    formatter: (value: NetworkCoverage[]) =>
      value
        .reduce<string[]>((acc, item) => {
          const { networks } = item || {};
          return [...acc, ...(networks?.map((network) => network.name) || [])];
        }, [])
        .join(", "),
  },
  {
    iconName: "git-network-outline",
    key: "IP_ROUTING",
    label: "IP Routing",
    formatter: () => "N/A", // NOTE: Not currently received
  },
  // Not a catalogue field: checkout works it out from the plan's info text, and hides the row without one.
  {
    iconName: "speedometer-outline",
    key: "speed",
    label: "Speed",
    formatter: (value: string) => value,
    isFlexColumn: true,
    dataContainerStyles: { marginLeft: 22 },
  },
  {
    iconName: "play-circle-outline",
    key: "isAutoStart",
    label: "Activation Policy",
    formatter: (value: boolean) =>
      value
        ? "The validity period starts when the eSIM connects to any supported network/s."
        : "N/A",
    isFlexColumn: true,
    dataContainerStyles: { marginLeft: 22 },
  },
  // NOTE: Will be false currently
  {
    iconName: "person-circle-outline",
    key: "isKycRequired",
    label: "Identity Verification",
    formatter: (value: boolean) => (value ? "Required" : "Not Required"),
    isFlexColumn: true,
    dataContainerStyles: { marginLeft: 22 },
  },
];

export const FIAT_MINIMUM_CENTS = 100;
