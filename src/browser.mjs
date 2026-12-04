import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

export async function launchBrowser({ chromium, install = installChromium, log = console.log } = {}) {
  chromium ??= (await import('playwright')).chromium;
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      const browser = await chromium.launch({ headless: false, timeout: 15000, ...(channel ? { channel } : {}) });
      log(`Using ${channel === 'chrome' ? 'installed Google Chrome' : channel === 'msedge' ? 'installed Microsoft Edge' : 'cached Chromium'}.`);
      return browser;
    } catch { /* Try next browser without exposing browser diagnostics. */ }
  }
  log('Installing Chromium for first-time use...');
  await install();
  return chromium.launch({ headless: false, timeout: 30000 });
}
function installChromium() {
  const require = createRequire(import.meta.url);
  const cli = join(dirname(require.resolve('playwright/package.json')), 'cli.js');
  const result = spawnSync(process.execPath, [cli, 'install', 'chromium', '--no-shell'], {
    stdio: 'inherit', env: { ...process.env, PLAYWRIGHT_DOWNLOAD_CONNECTION_TIMEOUT: process.env.PLAYWRIGHT_DOWNLOAD_CONNECTION_TIMEOUT || '120000' }
  });
  if (result.error || result.status !== 0) throw Error('Chromium setup failed.');
}
