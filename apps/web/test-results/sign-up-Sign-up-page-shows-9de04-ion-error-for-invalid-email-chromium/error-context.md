# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sign-up.spec.ts >> Sign-up page >> shows email validation error for invalid email
- Location: e2e/sign-up.spec.ts:40:7

# Error details

```
Error: Channel closed
```

```
Error: locator.fill: Target page, context or browser has been closed
Call log:
  - waiting for getByPlaceholder(/you@company.com/)

```

```
Error: browserContext.close: Test ended.
Browser logs:

<launching> /Users/pratyushkumar/Library/Caches/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-mac-arm64/chrome-headless-shell --disable-field-trial-config --disable-background-networking --disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-back-forward-cache --disable-breakpad --disable-client-side-phishing-detection --disable-component-extensions-with-background-pages --disable-component-update --no-default-browser-check --disable-default-apps --disable-dev-shm-usage --disable-edgeupdater --disable-extensions --disable-features=AvoidUnnecessaryBeforeUnloadCheckSync,BoundaryEventDispatchTracksNodeRemoval,DestroyProfileOnBrowserClose,DialMediaRouteProvider,GlobalMediaControls,HttpsUpgrades,LensOverlay,MediaRouter,PaintHolding,ThirdPartyStoragePartitioning,Translate,AutoDeElevate,RenderDocument,OptimizationHints,msForceBrowserSignIn,msEdgeUpdateLaunchServicesPreferredVersion --enable-features=CDPScreenshotNewSurface --allow-pre-commit-input --disable-hang-monitor --disable-ipc-flooding-protection --disable-popup-blocking --disable-prompt-on-repost --disable-renderer-backgrounding --force-color-profile=srgb --metrics-recording-only --no-first-run --password-store=basic --use-mock-keychain --no-service-autorun --export-tagged-pdf --disable-search-engine-choice-screen --unsafely-disable-devtools-self-xss-warnings --edge-skip-compat-layer-relaunch --disable-infobars --disable-search-engine-choice-screen --disable-sync --enable-unsafe-swiftshader --headless --hide-scrollbars --mute-audio --blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4 --no-sandbox --user-data-dir=/var/folders/_6/fn_8tr1x6xsccg6rk1ll9_lc0000gn/T/playwright_chromiumdev_profile-qwpXvi --remote-debugging-pipe --no-startup-window
<launched> pid=57115
[pid=57115][err] [0531/133000.091146:INFO:CONSOLE:28] "%cDownload the React DevTools for a better development experience: https://react.dev/link/react-devtools font-weight:bold", source: webpack-internal:///(app-pages-browser)/../../node_modules/.pnpm/next@16.2.4_@babel+core@7.29.0_@playwright+test@1.60.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/next-devtools/shared/forward-logs-shared.js (28)
[pid=57115][err] [0531/133000.199315:INFO:CONSOLE:28] "[HMR] connected", source: webpack-internal:///(app-pages-browser)/../../node_modules/.pnpm/next@16.2.4_@babel+core@7.29.0_@playwright+test@1.60.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/next-devtools/shared/forward-logs-shared.js (28)
[pid=57115][err] [0531/133000.804712:INFO:CONSOLE:28] "[Fast Refresh] rebuilding", source: webpack-internal:///(app-pages-browser)/../../node_modules/.pnpm/next@16.2.4_@babel+core@7.29.0_@playwright+test@1.60.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/next-devtools/shared/forward-logs-shared.js (28)
[pid=57115][err] [0531/133003.930464:INFO:CONSOLE:28] "%cDownload the React DevTools for a better development experience: https://react.dev/link/react-devtools font-weight:bold", source: webpack-internal:///(app-pages-browser)/../../node_modules/.pnpm/next@16.2.4_@babel+core@7.29.0_@playwright+test@1.60.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/next-devtools/shared/forward-logs-shared.js (28)
[pid=57115][err] [0531/133004.048330:INFO:CONSOLE:28] "[HMR] connected", source: webpack-internal:///(app-pages-browser)/../../node_modules/.pnpm/next@16.2.4_@babel+core@7.29.0_@playwright+test@1.60.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/next-devtools/shared/forward-logs-shared.js (28)
[pid=57115][err] [0531/133007.902135:INFO:CONSOLE:28] "%cDownload the React DevTools for a better development experience: https://react.dev/link/react-devtools font-weight:bold", source: webpack-internal:///(app-pages-browser)/../../node_modules/.pnpm/next@16.2.4_@babel+core@7.29.0_@playwright+test@1.60.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/next-devtools/shared/forward-logs-shared.js (28)
[pid=57115][err] [0531/133007.997527:INFO:CONSOLE:28] "[HMR] connected", source: webpack-internal:///(app-pages-browser)/../../node_modules/.pnpm/next@16.2.4_@babel+core@7.29.0_@playwright+test@1.60.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/next-devtools/shared/forward-logs-shared.js (28)
[pid=57115][err] [0531/133018.294834:INFO:CONSOLE:28005] "%cDownload the React DevTools for a better development experience: https://react.dev/link/react-devtools font-weight:bold", source: webpack-internal:///(pages-dir-browser)/../../node_modules/.pnpm/react-dom@19.2.4_react@19.2.4/node_modules/react-dom/cjs/react-dom-client.development.js (28005)
[pid=57115][err] [0531/133018.451967:INFO:CONSOLE:620] "Uncaught SyntaxError: Unexpected end of JSON input", source: webpack-internal:///(pages-dir-browser)/../../node_modules/.pnpm/next@16.2.4_@babel+core@7.29.0_@playwright+test@1.60.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/client/index.js (620)
[pid=57115][err] [0531/133018.459064:INFO:CONSOLE:28] "[HMR] connected", source: webpack-internal:///(pages-dir-browser)/../../node_modules/.pnpm/next@16.2.4_@babel+core@7.29.0_@playwright+test@1.60.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/next-devtools/shared/forward-logs-shared.js (28)
[pid=57115] <gracefully close start>
```