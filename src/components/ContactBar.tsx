import { ChevronDown, Mail, MessageCircle, Phone } from "lucide-react";

import { hasContact, phoneHref, siteContact, type SiteContact, whatsappHref } from "@/lib/contact";

const CONTACT = siteContact(import.meta.env);

const linkClass =
  "inline-flex min-h-8 items-center gap-1.5 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function ContactLinks({ contact = CONTACT, className }: { contact?: SiteContact; className?: string }) {
  return (
    <ul className={className}>
      {contact.email && (
        <li>
          <a href={`mailto:${contact.email}`} className={linkClass}>
            <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
            {contact.email}
          </a>
        </li>
      )}
      {contact.phone && (
        <li>
          <a href={phoneHref(contact.phone)} className={linkClass}>
            <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
            {contact.phone}
          </a>
        </li>
      )}
      {contact.whatsapp && (
        <li>
          <a href={whatsappHref(contact.whatsapp)} target="_blank" rel="noreferrer" className={linkClass}>
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            WhatsApp {contact.whatsapp}
          </a>
        </li>
      )}
    </ul>
  );
}

/**
 * GrottoMore's contact details across the top of every page: in full on desktop,
 * behind a "Contact us" toggle on phones. Hidden until the details are configured.
 */
export function ContactBar() {
  if (!hasContact(CONTACT)) return null;
  return (
    <aside aria-label="Contact GrottoMore" className="bg-primary text-[13px] text-primary-foreground">
      <div className="container hidden items-center justify-end gap-2 py-1 lg:flex">
        <span className="mr-2 font-semibold">Contact us</span>
        <ContactLinks className="flex items-center gap-5" />
      </div>
      <details className="container py-1 lg:hidden">
        <summary className="flex min-h-8 cursor-pointer list-none items-center justify-center gap-1 font-semibold [&::-webkit-details-marker]:hidden">
          Contact us
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </summary>
        <ContactLinks className="flex flex-col items-center gap-1 pb-2" />
      </details>
    </aside>
  );
}
