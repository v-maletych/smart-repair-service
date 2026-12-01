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

## If the app opens but shows "Немає зв’язку з сервером"
1. On the phone's browser open `http://<IP>:8080/actuator/health`. If it does not show `UP`, the network blocks
   phone → computer traffic (common on university/office Wi-Fi). The app itself is fine.
2. Fix: turn on the phone's **hotspot**, connect the Mac to it, run `ipconfig getifaddr en0` again, put the new IP into
   `.env`, and restart with `npx expo start --clear` (`EXPO_PUBLIC_*` values are baked into the bundle — `--clear` is required).
3. The IP changes whenever the Mac changes networks (home ↔ university) — update `.env` each time.

Note: `npx expo start --tunnel` only tunnels the JS bundle, **not** the backend API, so it does not solve this.

## Checks
```bash
npx tsc --noEmit     # typecheck
npx expo-doctor      # dependency/SDK health
npx expo start --web # same screens in a browser (no camera/QR)
```
