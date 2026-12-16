import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.computefrontier.tycoon.empire',
  appName: 'Compute Frontier 3',
  webDir: 'dist',
  loggingBehavior: 'none',
  backgroundColor: '#08101e',
  android: {
    backgroundColor: '#08101e',
    allowMixedContent: false,
    // Keep the debug APK playable without exposing the WebView inspector.
    webContentsDebuggingEnabled: false,
  },
}

export default config
