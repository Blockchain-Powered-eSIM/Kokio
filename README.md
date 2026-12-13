# Kokio

Travel eSIMs you can buy with a card or with stablecoins from a wallet that lives on your phone. Learn more at [kokio.app](https://kokio.app).

This is the mobile app, built with [Expo](https://expo.dev) and React Native.

## Getting started

### Prerequisites

- Node 24 and npm 11.16 or newer
- For Android: [Android Studio](https://developer.android.com/studio) and JDK 17
- For iOS (macOS only): Xcode and CocoaPods

### Install

```bash
git clone git@github.com:Blockchain-Powered-eSIM/Kokio.git
cd Kokio
npm ci
```

### Add your `.env`

Add the `.env` file in the project root. The app won't start without it.

### Run the app

```bash
npm run android
npm run ios
```

This builds a development build, installs it on your emulator, simulator or device, and starts Metro. After the first build, `npm start` is enough to reconnect.

Development builds only list test plans and add a test token to the wallet.

## Finding your way around

```
src/
  app/          Screens as Expo Router sees them. Each file only re-exports a screen from features/.
  features/     One folder per part of the app: shop, checkout, orders, esim, wallet, contacts, ...
  components/   UI shared by several features, such as the Button in components/ui/
  hooks/        Hooks shared by several features
  providers/    App-wide state: auth, wallet, Stripe, theme, toasts
  lib/          Plain TypeScript with no React: BFF client, auth, chain, constants, storage keys
  theme/        Colours for light and dark mode
android/, ios/  The native projects, committed to the repo
scripts/        Helpers used by npm scripts and CI
```

Some starting points:

- **A screen:** find its route in `src/app/`, then open the screen it points to in `src/features/`.
- **A call to the backend:** `src/lib/api/bff/`, one file per area (orders, eSIMs, coupons, ...).
- **Sign-in and passkeys:** `src/lib/auth/`.
- **Anything that makes the wallet sign:** `src/lib/chain/send-user-operation.ts`, the only file allowed to.
- **Colours:** `src/theme/colors.ts`, read in components through `useColors()`.

## Before you open a PR

```bash
npx tsc --noEmit
npm run lint
npx jest --ci
```

CI runs these and a few more checks on every pull request. [CONTRIBUTING.md](CONTRIBUTING.md) explains each check, how changes are made here, and the standards the code follows.
