#!/usr/bin/env node
import { launchBrowser } from './browser.mjs';
import { defaultDir, filePath, stageConfig, normalizedCookies, validate, hasLoggedInLocalStorage, saveSession, loadSession, deleteSession } from './core.mjs';
const usage = 'Usage: magenta-canvas login <qa|preprod> | validate <qa|preprod> | logout <qa|preprod> | --help';
async function login(cfg) {
  const browser = await launchBrowser();
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(cfg.cms, { waitUntil: 'domcontentloaded', timeout: 60000 });
    console.log('Complete approved SSO/MFA in the browser (up to 3 minutes).');
    const deadline = Date.now() + 180000;
    while (Date.now() < deadline) {
      if (page.isClosed()) throw Error('Login window closed.');
      const state = await context.storageState();
      if (hasLoggedInLocalStorage(state, cfg.cms)) {
        const cookies = normalizedCookies(state, cfg);
        let profile;
        try { profile = await validate({ cookies }, cfg); } catch { /* retry until deadline */ }
        if (profile) {
          await saveSession(defaultDir, cfg.stage, { storageState: { cookies, origins: state.origins.filter(o => o.origin === new URL(cfg.cms).origin) }, metadata: { username: profile.username, savedAt: new Date().toISOString(), lastValidatedAt: new Date().toISOString(), ...profile } });
          console.log('Authentication successful. Session saved locally:');
          console.log(filePath(defaultDir, cfg.stage));
          return;
        }
      }
      await new Promise(r => setTimeout(r, 2000));
    }
    throw Error('Authentication or frontend initialization timed out.');
  } finally { await browser.close().catch(() => {}); }
}
async function main() {
  const [command, target, ...extra] = process.argv.slice(2);
  if (command === '--help') { console.log(usage); return; }
  if (command === '--version') { console.log('1.1.0'); return; }
  if (!['login','validate','logout'].includes(command) || !['qa','preprod'].includes(target?.toLowerCase()) || extra.length) throw Error(usage);
  const cfg = stageConfig(target.toLowerCase());
  if (command === 'login') return login(cfg);
  if (command === 'logout') { await deleteSession(defaultDir, cfg.stage); console.log('Local session removed. Server session not revoked.'); return; }
  await validate(await loadSession(defaultDir, cfg.stage), cfg);
  console.log(`${cfg.stage.toUpperCase()} session validated successfully.`);
}
main().catch(error => { console.error('Operation failed. No new session confirmed.'); if (error.message === usage) console.error(usage); else console.error('Check browser setup, connectivity, or authentication and retry.'); process.exitCode = 1; });
