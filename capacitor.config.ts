import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.zyvalin.echoform',
  appName: 'ZYVALIN ECHOFORM',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
