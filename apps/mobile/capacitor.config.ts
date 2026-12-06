import type { CapacitorConfig } from "@capacitor/cli";
const config: CapacitorConfig = {
  appId: "pe.barrios.panaderia",
  appName: "Panadería Barrios",
  webDir: "../web/dist",
  loggingBehavior: "none",
  server: { androidScheme: "https", hostname: "localhost", cleartext: false },
  android: { allowMixedContent: false, webContentsDebuggingEnabled: false },
};
export default config;
