import { APP_PAGE_PATHS, getTenantIdFromPath } from './app-pages';

describe('getTenantIdFromPath', () => {
  it('lists the partner-with-us page', () => {
    expect(APP_PAGE_PATHS).toContain('partner-with-us');
  });

  it.each([
    ['/iiidem', 'iiidem'],
    ['/iiidem/', 'iiidem'],
    ['/iiidem/partner-with-us', 'iiidem'],
    ['//iiidem', 'iiidem'],
  ])('reads the tenant id from %s', (pathname, expected) => {
    expect(getTenantIdFromPath(pathname)).toBe(expected);
  });

  it.each(['/', '', '/partner-with-us', '/partner-with-us/'])('finds no tenant id in "%s"', pathname => {
    expect(getTenantIdFromPath(pathname)).toBe('');
  });

  it('finds no tenant id without a path', () => {
    expect(getTenantIdFromPath(undefined as any)).toBe('');
  });
});
