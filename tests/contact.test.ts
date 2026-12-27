import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasContact, internationalDigits, phoneHref, siteContact, whatsappHref } from '../src/lib/contact.ts';

test('local and international Ghanaian numbers give the same digits', () => {
  assert.equal(internationalDigits('024 123 4567'), '233241234567');
  assert.equal(internationalDigits('+233 24 123 4567'), '233241234567');
  assert.equal(internationalDigits('233-24-123-4567'), '233241234567');
});

test('phone and WhatsApp links use the international number', () => {
  assert.equal(phoneHref('0241234567'), 'tel:+233241234567');
  assert.equal(whatsappHref('0551234567'), 'https://wa.me/233551234567');
});

test('siteContact keeps only details that are set', () => {
  const c = siteContact({ VITE_CONTACT_EMAIL: ' hello@example.com ', VITE_CONTACT_PHONE: '', DEV: true });
  assert.deepEqual(c, { email: 'hello@example.com', phone: undefined, whatsapp: undefined });
  assert.equal(hasContact(c), true);
  assert.equal(hasContact(siteContact({})), false);
});
