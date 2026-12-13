import { defineScreencast, type Cast } from 'autokast';
import type { Page } from 'playwright';

export interface Scene {
  name: string;
  title: string;
  start?: { x: number; y: number };
  setup?(page: Page): Promise<void>;
  run(cast: Cast): Promise<void>;
}

// Pass the same duration to zoomTo and zoomOut so the capture waits match the render.
export const camera = { duration: 450, easing: 'smooth' } as const;
const viewport = { width: 1280, height: 720 };

export function screencast(scene: Scene) {
  // Chromium's headless shell lacks a PDF viewer. Full Chromium uses real time.
  const pdf = scene.name === 'view-pdf';
  const browserPath = pdf ? process.env.PDF_CHROMIUM || '/usr/bin/chromium' : undefined;
  return defineScreencast({
    name: scene.name,
    url: process.env.LAB_URL,
    viewport, deviceScaleFactor: 2, colorScheme: 'light',
    browser: { executablePath: browserPath, contextOptions: { locale: 'en-US', timezoneId: 'UTC' } },
    capture: { mode: pdf ? 'realtime' : 'frame-perfect', fps: 30, format: 'png' },
    cursor: { start: scene.start ?? { x: 550, y: 440 }, speed: 1.15, curvature: 0.12 },
    pacing: { startDelay: 450, afterClick: 200, beforeClick: 100, endDelay: 1000 },
    typing: { delay: 65, variance: 0.2 },
    render: {
      size: viewport, fps: 30,
      frame: { padding: 0, shadow: false, radius: 0, chrome: 'none' },
      cursor: { size: 2.15, hideAfter: 900, click: { type: 'ring', color: '#f37626' } },
      zoom: camera,
      keystrokes: { show: 'shortcuts', size: 1.25 },
      encode: { crf: 16, preset: 'medium' }
    },
    async setup({ page }) {
      page.setDefaultTimeout(25000);
      await page.locator('.jp-Launcher').waitFor();
      await page.locator('#jupyterlab-splash').waitFor({ state: 'detached' });
      await page.evaluate(() => document.fonts.ready);
      await scene.setup?.(page);
    },
    run: scene.run
  });
}
