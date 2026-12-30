// The site's address is dropcut.lucashdo.com. Cloudflare Pages also serves every page at
// dropcut.pages.dev, which was the address before: from there each page sends the visitor to the
// same page here. `_redirects` can't do it, because it doesn't see the domain.
// Previews (<name>.dropcut.pages.dev) stay as they are.
// The files that no one opens on their own don't come through here: see public/_routes.json.
const OLD_HOST = 'dropcut.pages.dev';
const HOST = 'dropcut.lucashdo.com';

export function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (url.hostname !== OLD_HOST) return next();
  // Every page ends in a slash: one step instead of two.
  const slash = /(\/|\.\w+)$/.test(url.pathname) ? '' : '/';
  return Response.redirect(`https://${HOST}${url.pathname}${slash}${url.search}`, 301);
}
