import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldOfferInstall } from '../js/install.js';

const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const MAC = IPAD; // A Mac's Safari reports the same thing; only the touch screen tells them apart.
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

test('an iPad in Safari is shown how to add Golf to the home screen', () => {
  assert.equal(shouldOfferInstall({ userAgent: IPAD, maxTouchPoints: 5, standalone: false }), true);
});

test('an iPhone in Safari is shown how too', () => {
  assert.equal(shouldOfferInstall({ userAgent: IPHONE, maxTouchPoints: 5, standalone: false }), true);
});

test('once opened from the home-screen icon, the how-to never appears', () => {
  assert.equal(shouldOfferInstall({ userAgent: IPAD, maxTouchPoints: 5, standalone: true }), false);
});

test('computers are not shown the iPad how-to', () => {
  assert.equal(shouldOfferInstall({ userAgent: MAC, maxTouchPoints: 0, standalone: false }), false);
  assert.equal(shouldOfferInstall({ userAgent: WINDOWS, maxTouchPoints: 0, standalone: false }), false);
});
