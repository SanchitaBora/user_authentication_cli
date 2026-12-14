import { hasLoggedInLocalStorage, normalizedCookies } from './core.mjs';

// Never navigate or reload during polling. Only inspect the Canvas page.
export async function waitForSession(page, context, cfg, validate, {
  timeoutMs = 180000, intervalMs = 1000, now = Date.now,
  sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
} = {}) {
  const deadline = now() + timeoutMs;
  const origin = new URL(cfg.cms).origin;
  while (now() < deadline) {
    if (page.isClosed()) throw Error('Login window closed.');
    let ready = false;
    try {
      if (new URL(page.url()).origin === origin) {
        ready = await page.evaluate(expected => location.origin === expected && localStorage.getItem('isUserLoggedIn') === 'true', origin);
      }
    } catch { /* Navigation may destroy the execution context; retry passively. */ }
    if (ready) {
      let state, profile, cookies;
      try {
        // Read only the active Canvas origin; avoid storageState's origin collection pages.
        const localStorage = await page.evaluate(expected => {
          if (location.origin !== expected || window.localStorage.getItem('isUserLoggedIn') !== 'true') return null;
          return Object.keys(window.localStorage).map(name => ({ name, value: window.localStorage.getItem(name) }));
        }, origin);
        if (localStorage) {
          state = { cookies: await context.cookies(), origins: [{ origin, localStorage }] };
          cookies = normalizedCookies(state, cfg);
          if (hasLoggedInLocalStorage(state, cfg.cms)) profile = await validate({ cookies }, cfg);
        }
      } catch { /* API or navigation transient failure; no browser reload. */ }
      if (profile && now() < deadline && !page.isClosed()) return { cookies, origins: state.origins, profile };
    }
    await sleep(intervalMs);
  }
  throw Error('Authentication or frontend initialization timed out.');
}
