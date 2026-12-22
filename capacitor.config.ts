import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.wellbeing.hub',
  appName: 'Wellbeing Hub',
  webDir: 'dist',
  android: {
    allowMixedContent: false
  }
};

export default config;
