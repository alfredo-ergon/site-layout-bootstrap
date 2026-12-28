import { site } from "../src/data/site";

/**
 * One public origin.
 *
 * Every Pages project also answers on <project>.pages.dev, and that alias
 * serves the PRODUCTION deployment: same HTML, same Function, same secrets,
 * with none of the zone's WAF or rate-limiting rules in front of it, and a
 * full duplicate of every page for a search engine to find.
 *
 * So a request on the bare alias (three labels: project.pages.dev) is sent to
 * the real origin. Previews live on <branch>.<project>.pages.dev and
 * <hash>.<project>.pages.dev, four labels, and keep working; `wrangler pages
 * dev` answers on localhost. Nothing here names the project, so a rename
 * cannot silently switch it off.
 *
 * Before the custom domain answers, the redirect would send visitors to a
 * dead host. While site.url is still the example.com placeholder, everything
 * passes through untouched. Once the real domain serves the site, set
 * site.url and the redirect switches itself on.
 *
 * Cost: runs for every request public/_routes.json does not exclude. Static
 * assets are excluded there, so a page view is about one invocation. Responses
 * through next() keep the headers from public/_headers.
 */

interface PagesContext {
  request: Request;
  next: () => Promise<Response>;
}

const ORIGIN = new URL(site.url);
const ORIGIN_IS_PLACEHOLDER = ORIGIN.hostname === "example.com";

const isProductionAlias = (hostname: string): boolean =>
  hostname.endsWith(".pages.dev") && hostname.split(".").length === 3;

export const onRequest = async ({ request, next }: PagesContext): Promise<Response> => {
  const url = new URL(request.url);
  if (ORIGIN_IS_PLACEHOLDER || !isProductionAlias(url.hostname)) return next();

  url.protocol = ORIGIN.protocol;
  url.host = ORIGIN.host;
  return Response.redirect(url.href, 301);
};
