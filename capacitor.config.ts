import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  android: {
    allowMixedContent: true,
    backgroundColor: '#090909',
  },
  appId: 'ir.muse.app',
  appName: 'MUSE',
  server: {
    androidScheme: 'https',
    cleartext: true,
  },
  webDir: 'dist',
}

export default config
