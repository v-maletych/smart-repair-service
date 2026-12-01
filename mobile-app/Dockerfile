# Expo dev server in a container (optional — usually you run `npx expo start` on the host).
# The phone with Expo Go must reach the HOST's LAN IP, so set REACT_NATIVE_PACKAGER_HOSTNAME to it.
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV CI=1 EXPO_NO_TELEMETRY=1
EXPOSE 8081
CMD ["npx", "expo", "start", "--lan", "--port", "8081"]
