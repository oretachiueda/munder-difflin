'use strict';

const { test, expect, _electron: electron } = require('@playwright/test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '../..');

test('launches the onboarding window in an isolated profile', async () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'munder-difflin-e2e-'));
  const userData = path.join(sandbox, 'user-data');
  const home = path.join(sandbox, 'home');
  fs.mkdirSync(home, { recursive: true });

  const env = {
    ...process.env,
    HOME: home,
    USERPROFILE: home,
    DO_NOT_TRACK: '1'
  };
  delete env.ELECTRON_RENDERER_URL;
  delete env.ELECTRON_RUN_AS_NODE;

  let electronApp;
  try {
    electronApp = await electron.launch({
      args: [projectRoot, `--user-data-dir=${userData}`],
      cwd: projectRoot,
      env
    });

    const actualUserData = await electronApp.evaluate(({ app }) => app.getPath('userData'));
    expect(fs.realpathSync(actualUserData)).toBe(fs.realpathSync(userData));

    const window = await electronApp.firstWindow();
    await expect(window).toHaveTitle('Munder Difflin');
    await expect(window.getByText('WELCOME TO MUNDER DIFFLIN')).toBeVisible();
    await expect(window.getByRole('button', { name: "I'M TECHNICAL" })).toBeVisible();
    await expect(window.getByRole('button', { name: "I'M NON-TECHNICAL" })).toBeVisible();

    expect(fs.existsSync(path.join(home, 'HarnessAgents'))).toBe(false);
  } finally {
    if (electronApp) await electronApp.close();
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});
