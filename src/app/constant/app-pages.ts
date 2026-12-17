/**
 * Pages of this app other than the landing page. Each is served at
 * '/<tenant id>/<page>', or at '/<page>' when the tenant comes from the subdomain,
 * so a first path segment listed here is a page, never a tenant id.
 */
export const APP_PAGE_PATHS = ['partner-with-us', 'helpcenter'];

/** The tenant id: the first path segment, unless it is one of this app's pages. '' when there is none. */
export function getTenantIdFromPath(pathname: string): string {
  const id = (pathname || '').split('/').find(Boolean) || '';
  return APP_PAGE_PATHS.includes(id) ? '' : id;
}
