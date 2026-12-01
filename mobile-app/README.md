# Smart Repair — mobile client (Expo SDK 58)

Client app: create a repair request with photos, approve/reject estimates, track status, notifications, scan the device QR label.

## Run on your phone (Expo Go)
1. Install **Expo Go** from the App Store / Google Play. Check its SDK in Expo Go → Settings (this project uses **SDK 58**).
2. Start the backend: `docker compose up -d` in the project root.
3. Put your computer's Wi-Fi IP into `mobile-app/.env` (macOS: `ipconfig getifaddr en0`):
   `EXPO_PUBLIC_API_URL=http://192.168.x.x:8080/api`
4. `npm install && npx expo start` → scan the QR code (iPhone: Camera app, Android: Expo Go). Phone and computer must be on the same Wi-Fi.
5. Log in: `client@repair.local` / `Client123!`.

If Expo Go reports an SDK mismatch: `npx expo install expo@^<your Expo Go SDK> --fix`.
If the network blocks LAN connections: `npx expo start --tunnel`.

## Checks
```bash
npx tsc --noEmit     # typecheck
npx expo-doctor      # dependency/SDK health
npx expo start --web # same screens in a browser (no camera/QR)
```
