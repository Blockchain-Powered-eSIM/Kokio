# Contributing to Kokio

How changes get made in this repo, what every pull request has to pass, and the standards the code follows. If you haven't set up the app yet, start with the [README](README.md).

## Workflow

1. Branch off `dev`.
2. Make one change. A bug fix and an unrelated tidy-up are two pull requests.
3. Run the checks below until they pass.
4. Open a pull request into `dev`.

Releases move from `dev` to `staging` to `production` through pull requests too. See [Releasing](#releasing).

## Checks

CI runs all of these on every push and pull request (`.github/workflows/quality-gate.yml`). Run them locally first, so a pull request is green before anyone reviews it:

```bash
npx expo-doctor
npx tsc --noEmit
npm run lint
npm run lint:console
npx jest --ci
npx tsc --noEmit -p tsconfig.test.json
npm run check:bundle-size
npm run audit
```

### When each one fails

**`npx expo-doctor`** fails when a dependency doesn't match the Expo SDK version, or the app config has a problem. Use the version it suggests. One check is switched off on purpose in `package.json` (`appConfigFieldsNotSyncedCheck`), because the native projects are committed.

**`npx tsc --noEmit`** fails on any type error. TypeScript runs in strict mode, and unused variables and parameters are errors. A parameter you have to keep but don't use can start with `_`.

**`npm run lint`** runs ESLint with Expo's rules plus these project rules:

- **Unused variables.** Remove them, or start the name with `_` if it has to stay.
- **File and folder names under `src/`** must be kebab-case (`order-card.tsx`, not `OrderCard.tsx`). Expo Router's own names are allowed: `_layout`, `+not-found`, `(group)` and `[param]`.
- **Imports.**
  - Use `@/` instead of climbing two or more folders (`@/lib/logger`, not `../../lib/logger`).
  - Nothing imports from `@/app`. Routes only point at screens.
  - `src/components/` and `src/hooks/` never import from a feature.
  - `src/lib/` never imports from `components/`, `hooks/` or `providers/`.
- **Wallet signing.** Calling `sendUserOperation`, `writeContract`, any `sign...` method or a `kokio-sdk` wallet method anywhere fails, except in `src/lib/chain/send-user-operation.ts`. Go through `sendAndConfirmUserOperation`, which checks every call before the passkey prompt. If you start using a new SDK method that signs, add it to the list in `eslint.config.js`.
- **React hooks rules** come from Expo's config. Fix them instead of silencing them: React Compiler quietly skips any component with a `react-hooks` rule turned off, so that component loses its automatic memoisation.

**`npm run lint:console`** fails on any `console.*` call in `src/`. Use the logger instead:

```ts
import { logger } from "@/lib/logger";

logger.error("ORDER_PREVIEW_FAILED", { error });
```

The first argument is a fixed event code; the second is detail for debugging. Development builds print both. Release builds print nothing and keep only the code in memory, never the detail, so a code must never contain user data.

**`npx jest --ci`** runs the unit tests. Tests live in a `__tests__/` folder next to the code they test. `npm test` starts Jest in watch mode, which is handy while you work but never finishes, so CI uses `--ci`.

**`npx tsc --noEmit -p tsconfig.test.json`** type-checks the test files.

**`npm run check:bundle-size`** fails if the Android JavaScript bundle grows past its limit (5.80 MB). The usual cause is importing a whole library when you need one function, such as `import _ from "lodash"` instead of `import get from "lodash/get"`. If the growth is on purpose, raise `LIMIT_BYTES` in `scripts/check-bundle-size.mjs` in the same pull request and say why.

**`npm run audit`** fails on any npm security advisory that isn't accepted in `audit-ci.jsonc`. Update the package if you can. Only accept an advisory with a comment saying why it can't hurt the app, as the existing entries do.

## Writing code

### Do

- **Put code where it belongs.** A screen and its parts go in `src/features/<feature>/`: the screen, styles and helpers at the root, hooks in `hooks/`, components in `components/`, tests in `__tests__/`.
- **Reuse before you write.** Look in `src/components/ui/`, `src/hooks/` and `src/lib/` first. Anything used in two places belongs there, not copied:
  - constants in `src/lib/constants/`
  - storage keys in `src/lib/storage/keys.ts`
  - React Query keys in `src/lib/query-keys.ts`
- **Use the theme.** Read colours with `useColors()` and build styles with `useThemedStyles()`, so light and dark mode both work.
- **Use the shared `Button`** with its sizes and variants. The same kind of element should look the same everywhere.
- **Keep the service badge in headers.** The `!` badge that shows when the server reports a problem is added by the shared header components. A screen that sets its own `headerRight`, or draws its own header, must render `<ServiceStatusBadge />` as the last item on the right, or the badge goes missing on that screen. Header buttons use `HeaderIconButton` (36 pt square), so the iOS glass around them stays round.
- **Check every state of a screen you change:** each order and eSIM status, light and dark mode, and a larger system font size. Text should wrap or shrink, never get cut off.
- **Test on both platforms**, and on a release build when you change anything native. Release builds run R8 on Android; development builds don't.
- **Change native settings in two places:** in `app.config.js` and in `android/gradle.properties` or `ios/Podfile.properties.json`. The native projects are committed, so the config alone doesn't reach them.
- **Write comments that say why,** not what the next line does. Use `/** */` only on exported functions and types; use `//` everywhere else.
- **Add a test for logic you write:** helpers, hooks, anything with a branch or a calculation.
- **Pin exact versions** when you add a dependency, and check the package first: who maintains it, how widely it's used, and when it was last released.

### Don't

- **Don't commit `.env`, keys or keystores.** Every value in `.env` is built into the app and can be read from it, so nothing secret belongs there either.
- **Don't change a value in `src/lib/storage/keys.ts`.** Each one names data already saved on users' phones, and changing it loses that data.
- **Don't edit `src/lib/api/bff/generated/kokio-bff.d.ts` by hand.** Regenerate it from the BFF's latest OpenAPI file:

  ```bash
  npm run gen:bff-types -- ../kokio-bff-openapi-3.1.md
  ```

- **Don't add a dependency for something a few lines can do.**
- **Don't silence a lint rule** with `eslint-disable` unless there's no other way. If you must, add a comment saying why.
- **Don't mix unrelated changes** in one commit or pull request.

## Commits and pull requests

Write commit subjects as a plain sentence saying what changes, the way the history already reads:

```
Keep card logos inside the payment method row
```

Use the body to say why, when the subject doesn't already make that obvious.

A pull request should say:

- what changed and why
- how to test it: which screen, what to tap, what should happen
- screenshots for any UI change, on iOS and Android

## Releasing

Promote with a pull request from `dev` into `staging`, then from `staging` into `production`. The Release Policy check compares the version in `package.json` with the target branch:

- **No label:** the version must go up. Merging ships a new store build.
- **`ota` label:** the version must stay the same, and only `src/`, `assets/`, `config/` and `global.css` may change. Merging ships an over-the-air update.
- **`release-retry` label:** the version must stay the same. Merging builds the same version again.

After changing the version, run `npm run postinstall` and commit the native files it updates (`Info.plist`, `Expo.plist`, `build.gradle`), or the check fails.

Android always ships. Add the `ios` label to ship iOS as well; the iOS workflows stay off until an Apple Developer account is connected.
