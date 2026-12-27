/** Phone and WhatsApp links for Ghanaian numbers, and GrottoMore's own contact details. */

/** Digits in international form: "024 123 4567" and "+233 24 123 4567" both give "233241234567". */
export function internationalDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('0')) return `233${digits.slice(1)}`;
  return digits;
}

export function phoneHref(phone: string): string {
  return `tel:+${internationalDigits(phone)}`;
}

export function whatsappHref(phone: string): string {
  return `https://wa.me/${internationalDigits(phone)}`;
}

export interface SiteContact {
  email?: string;
  phone?: string;
  whatsapp?: string;
}

/**
 * GrottoMore's support details, set per deployment with VITE_CONTACT_EMAIL,
 * VITE_CONTACT_PHONE and VITE_CONTACT_WHATSAPP. Unset ones are left out, so nothing
 * made-up can ever reach the live site. Pass import.meta.env.
 */
export function siteContact(env: Record<string, string | boolean | undefined>): SiteContact {
  const pick = (key: string) => {
    const value = env[key];
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
  };
  return {
    email: pick('VITE_CONTACT_EMAIL'),
    phone: pick('VITE_CONTACT_PHONE'),
    whatsapp: pick('VITE_CONTACT_WHATSAPP'),
  };
}

export function hasContact(c: SiteContact): boolean {
  return Boolean(c.email || c.phone || c.whatsapp);
}
