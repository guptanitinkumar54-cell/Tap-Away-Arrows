import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.saived.tapawayarrows',
  appName: 'Tap Away Arrows',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
