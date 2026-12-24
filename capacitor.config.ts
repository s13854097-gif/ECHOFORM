import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.zyvalin.echoform',
  appName: 'ZYVALIN ECHOFORM',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  backgroundColor: '#010103',
  android: {
    backgroundColor: '#010103',
  },
  plugins: {
    SplashScreen: {
      backgroundColor: '#010103',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
};

export default config;
