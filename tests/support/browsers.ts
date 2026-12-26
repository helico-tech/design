/**
 * WebKit runs on Linux, so on GitHub for each push. On a Mac every page that Playwright records in WebKit leaves graphics
 * memory (`ioclasscount IOSurface`) behind until the next login. Near 50 000 the window system stops, and everybody is
 * logged out: it happened twice on the Mac of the owner. `WEBKIT=1` turns it on here, without recording.
 */
export const withWebKit = process.platform !== 'darwin' || process.env['WEBKIT'] === '1';
export const mayRecordWebKit = process.platform !== 'darwin';
