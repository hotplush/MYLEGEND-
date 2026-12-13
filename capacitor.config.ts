import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.hotplush.mylegend',
  appName: 'ESOTERIC BATTLE',
  webDir: 'dist',
  backgroundColor: '#070616',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    backgroundColor: '#070616',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#070616',
      showSpinner: false,
    },
  },
};

export default config;
