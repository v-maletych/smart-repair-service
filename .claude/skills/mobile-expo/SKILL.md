---
name: mobile-expo
description: Conventions for the Expo React Native client in mobile-app/ — Expo SDK 58 + Expo Go, expo-router in src/app, SecureStore auth, camera/photo upload, QR scanning, polling + local notifications, web build for testing. Use when adding or changing mobile screens.
---

# Mobile client conventions — `mobile-app/`

Stack: **Expo SDK 58** (React Native 0.88, React 19.3), TypeScript, expo-router, TanStack Query, axios, expo-secure-store,
expo-image-picker, expo-camera (`CameraView` + `onBarcodeScanned`), expo-notifications (local only), @expo/vector-icons.
Also read `mobile-app/AGENTS.md`: Expo APIs change every SDK — check https://docs.expo.dev/versions/v58.0.0/ before using an API,
and always add packages with `npx expo install <pkg>` (SDK-compatible versions).

## Testing on a phone — Expo Go
- Install **Expo Go** (App Store / Google Play). In `mobile-app/`: `npx expo start`, scan the QR (iOS: Camera app, Android: Expo Go).
- **SDK must match Expo Go.** Expo Go → Settings shows its SDK. If it is not 58: `npx expo install expo@^<sdk> --fix`.
- `mobile-app/.env`: `EXPO_PUBLIC_API_URL=http://<computer LAN IP>:8080/api` (macOS: `ipconfig getifaddr en0`). `localhost` does NOT work on a phone. After changing `.env` restart with `npx expo start --clear` (EXPO_PUBLIC_* is inlined at bundle time).
- Phone can't reach the API (check `http://<IP>:8080/actuator/health` in the phone browser)? Network blocks LAN traffic → use the phone's hotspot and the new IP. `--tunnel` does NOT help: it tunnels only the JS bundle, not the backend.
- No remote push in Expo Go (Android, SDK 53+) → `useNotificationWatcher` polls `/notifications/unread-count` every 15 s and shows **local** notifications (`trigger: null`); tapping opens the request.

## Testing without a phone
`npx expo start --web --port 8081` runs the same screens in a browser (backend CORS allows `localhost:8081`). Token falls back to localStorage on web; camera/QR/local notifications need a real device.

## Structure (expo-router, routes in `src/app/`)
```
src/app/_layout.tsx              providers + root Stack
src/app/index.tsx                redirect → /requests or /login
src/app/(auth)/login.tsx, register.tsx
src/app/(tabs)/_layout.tsx       bottom tabs + notification watcher + unread badge
src/app/(tabs)/requests.tsx      my requests, filter chips, pull-to-refresh
src/app/(tabs)/new.tsx           device picker/add, description, camera/gallery photos (≤5)
src/app/(tabs)/scan.tsx          QR scanner: smartrepair://device/{uuid} → GET /devices/qr/{token}
src/app/(tabs)/notifications.tsx, profile.tsx
src/app/request/[id].tsx         status, estimate approve/reject (ConfirmModal), photos, timeline, cancel
src/app/device/[id].tsx, devices.tsx
src/api (client, endpoints, tokenStore, types) · src/auth · src/components · src/hooks · src/utils/theme.ts
```

## Rules
- Token only in `expo-secure-store` (via `tokenStore`). Same accounts/backend as Web.
- Photo upload uses `fetch` + `FormData` `{ uri, name, type }` (native) — not axios. Compress with `quality: 0.6`.
- Protected images: `components/AuthImage` (native `Image` with `headers`, blob on web).
- Buttons follow `allowedActions` from the backend; backend still validates. Confirmations use `ConfirmModal`, not `Alert` (works on web too).
- Status labels/colors in `utils/theme.ts` must match web `utils/labels.ts`. UI text in Ukrainian.
- Before done: `npx tsc --noEmit` and `npx expo-doctor`.
