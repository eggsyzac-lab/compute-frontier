import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.computefrontier.tycoon.advanced',
  appName: 'Compute Frontier Advanced',
  webDir: 'dist',
  loggingBehavior: 'none',
  backgroundColor: '#10181d',
  android: {
    backgroundColor: '#10181d',
    allowMixedContent: false,
    // Keep the debug APK playable without exposing the WebView inspector.
    webContentsDebuggingEnabled: false,
  },
}

export default config
