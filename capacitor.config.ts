import type { CapacitorConfig } from '@capacitor/cli';
import * as fs from 'fs';
import * as path from 'path';

let serverUrl = process.env.CAPACITOR_SERVER_URL;

if (!serverUrl) {
  const configPath = path.join(__dirname, 'mobile-config.json');
  if (fs.existsSync(configPath)) {
    try {
      const data = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      if (data.serverUrl && data.serverUrl.trim() !== '') {
        serverUrl = data.serverUrl.trim();
      }
    } catch {
      // fallback
    }
  }
}

const config: CapacitorConfig = {
  appId: 'ph.edu.tcc.actipass',
  appName: 'TCC ActiPass',
  webDir: 'out',
  server: {
    cleartext: true,
    androidScheme: 'https',
    ...(serverUrl ? { url: serverUrl } : {})
  },
};

export default config;
