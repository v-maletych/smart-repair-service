---
name: mobile-expo
description: Conventions for the Expo React Native client in mobile-app/ — Expo Go SDK matching, expo-router navigation, SecureStore auth, camera/photo upload, QR scanning, polling and local notifications. Use when adding or changing mobile screens.
---

# Mobile client conventions — `mobile-app/`

Stack: Expo (managed workflow) + TypeScript, expo-router, TanStack Query, axios, expo-secure-store, expo-image-picker, expo-camera (photos + barcode/QR scanning), expo-notifications (local only).

## Testing on a phone — Expo Go
- Install **Expo Go** from App Store / Google Play. Run `npx expo start` in `mobile-app/`, scan the QR (iOS: Camera app, Android: Expo Go).
- **Expo Go supports one SDK version.** The project's `expo` version must match the SDK of Expo Go installed on the phone. Check in Expo Go → Settings; upgrade with `npx expo install expo@^<sdk> --fix`.
- Phone and computer on the same Wi-Fi. API URL = computer LAN IP: `EXPO_PUBLIC_API_URL=http://192.168.x.x:8080/api` in `mobile-app/.env`. `localhost` does NOT work on a phone. If network is restricted use `npx expo start --tunnel`.
- Remote push notifications are not available in Expo Go → we use backend notifications + polling + **local** notifications.

## Structure (expo-router)
```
app/
  _layout.tsx               QueryClientProvider + AuthProvider, redirect to (auth) if no token
  (auth)/login.tsx, register.tsx
  (tabs)/_layout.tsx        bottom tabs: Requests, New, Scan, Notifications, Profile
  (tabs)/index.tsx          my requests (status chips, pull-to-refresh)
  (tabs)/new.tsx            create request: choose/create device, description, photos (camera/gallery)
  (tabs)/scan.tsx           QR scanner → device → its requests
  (tabs)/notifications.tsx
  (tabs)/profile.tsx
  request/[id].tsx          detail + status timeline + estimate approve/reject
  devices/...               my devices
src/api, src/auth, src/components, src/hooks
```

## Rules
- Token in `expo-secure-store`, never AsyncStorage. Same backend + same accounts as Web.
- Photo upload: `FormData` with `{ uri, name, type }`, compress via image-picker `quality: 0.6`.
- Polling: `useQuery` with `refetchInterval: 15000` for notifications unread count and the open request; when unread count grows → `Notifications.scheduleNotificationAsync` (local) + badge on tab.
- Approve/reject: confirmation dialog, reject requires comment. Handle 409/422 from backend (show `message`).
- Mobile-oriented UX: bottom tabs, large touch targets, pull-to-refresh, camera, QR — not a copy of web screens.
- UI text in Ukrainian.

## Commands
```bash
cd mobile-app && npm install && npx expo start
npx expo-doctor        # check dependency/SDK compatibility
```
