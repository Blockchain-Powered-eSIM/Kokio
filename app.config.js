const packageJson = require("./package.json");

const { version } = packageJson;

module.exports = ({ config }) => {
  const privateConfig = {
    authServerBaseUrl: process.env.AUTH_SERVER_BASE_URL,
    redirectUri: process.env.REDIRECT_URI,
    apiBaseUrl: process.env.API_BASE_URL,
    alchemyApiKey: process.env.ALCHEMY_API_KEY,
    pimlicoApiKey: process.env.PIMLICO_API_KEY,
    gasManagerPolicyId: process.env.GAS_MANAGER_POLICY_ID,
    chainId: process.env.CHAIN_ID,
    chainRpcUrl: process.env.CHAIN_RPC_URL,
    stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    stripeMerchantIdentifier: process.env.STRIPE_MERCHANT_IDENTIFIER,
    externalWalletCallback: process.env.EXTERNAL_WALLET_CALLBACK,
  };

  return {
    ...config,
    name: "Kokio",
    slug: "kokio",
    owner: "kokio-sg",
    version,
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "kokio",
    userInterfaceStyle: "automatic",
    runtimeVersion: version,
    ios: {
      supportsTablet: true,
      bundleIdentifier: "app.kokio.mobile",
      associatedDomains: ["webcredentials:kokio.app", "applinks:kokio.app"],
      config: {
        usesNonExemptEncryption: false,
      },
      version,
      infoPlist: {
        NSPhotoLibraryUsageDescription:
          "This app may access your photo library when selecting or sharing images.",
      },
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/images/adaptive-icon.png",
        backgroundColor: "#242427",
      },
      package: "app.kokio.mobile",
      version,
      intentFilters: [
        {
          action: "VIEW",
          autoVerify: true,
          data: [
            { scheme: "https", host: "kokio.app", pathPrefix: "/callback" },
            { scheme: "https", host: "kokio.app", pathPrefix: "/moonpay-return" },
          ],
          category: ["BROWSABLE", "DEFAULT"],
        },
      ],
    },
    plugins: [
      [
        "expo-build-properties",
        {
          android: {
            compileSdkVersion: 37,
            targetSdkVersion: 36,
            minSdkVersion: 24,
            enableMinifyInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
          },
          ios: {
            deploymentTarget: "17.0",
            useFrameworks: "dynamic",
          },
        },
      ],
      [
        // Plain background, no logo: the app's animated splash (KokioSplash) takes over with the mascot, and a
        // logo here would jump when it does. Keep the colour the same as KokioSplash's background.
        "expo-splash-screen",
        {
          backgroundColor: "#242427",
          dark: {
            backgroundColor: "#242427",
          },
        },
      ],
      "expo-router",
      "expo-font",
      [
        "expo-secure-store",
        {
          configureAndroidBackup: true,
          faceIDPermission:
            "Allow $(PRODUCT_NAME) to access your Face ID biometric data.",
        },
      ],
      "expo-asset",
      "expo-web-browser",
      [
        "expo-camera",
        {
          cameraPermission: "Kokio uses your camera to scan wallet address QR codes.",
          recordAudioAndroid: false,
        },
      ],
      [
        "@stripe/stripe-react-native",
        {
          merchantIdentifier:
            process.env.STRIPE_MERCHANT_IDENTIFIER,
          enableGooglePay: true,
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    updates: {
      url: "https://u.expo.dev/8dc9c10c-4c1d-4711-9ffd-39264bc209e1",
    },
    extra: {
      eas: {
        projectId: "8dc9c10c-4c1d-4711-9ffd-39264bc209e1",
      },
      ...privateConfig,
    },
  };
};
