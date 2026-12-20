import { readdir } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('first start explains missing settings without requesting a player', async ({ page }) => {
    const requests: string[] = [];
    await page.route('https://**', (route) => {
        requests.push(route.request().url());
        return route.abort();
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Set up Threekit' })).toBeVisible();
    await expect(page.getByRole('listitem')).toHaveCount(3);
    expect(requests).toEqual([]);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
});
test('one script brings its own styles and leaves the host page intact', async ({ page }) => {
    expect(await readdir('tmp/widget')).toEqual(['threekit-embed.js']);
    await page.route('**/host.html', (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><p>Host page</p><div id="threekit-player"></div>',
        })
    );
    await page.goto('/host.html');
    const host = page.getByText('Host page');
    const margin = await host.evaluate((el) => getComputedStyle(el).margin);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const player = page.waitForRequest('https://preview.threekit.com/**', { timeout: 6000 });
    await page.route('**/*', (route) =>
        route.fulfill({
            contentType: 'application/javascript',
            body: 'window.threekitPlayer = () => new Promise(() => {})',
        })
    );
    await page.addScriptTag({ path: 'tmp/widget/threekit-embed.js' });
    const url = new URL((await player).url());
    expect(url.pathname).toContain('threekit-player');
    expect(url.searchParams.get('bearer_token')).toBe('test');
    expect(errors).toEqual([]);
    await expect(page.getByRole('status')).toHaveCSS('position', 'absolute');
    await expect(host).toHaveCSS('margin', margin);
});
