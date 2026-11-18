/**
 * Public URL of the site, used for links meant to be opened on other devices (e.g. QR codes).
 * Falls back to the current origin, which is only reachable from other devices once deployed.
 */
export const publicSiteUrl: string =
  import.meta.env.VITE_PUBLIC_SITE_URL || window.location.origin
