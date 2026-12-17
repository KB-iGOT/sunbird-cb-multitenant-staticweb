import { isPageRoute, PAGE_ROUTES } from './help-center.interface';

describe('help center pages', () => {
  it('lists the sub-pages a theme can open', () => {
    expect(PAGE_ROUTES).toEqual(['helpcenter', 'partner-with-us']);
  });

  it.each(['helpcenter', 'partner-with-us'])('knows %s as a page route', segment => {
    expect(isPageRoute(segment)).toBe(true);
  });

  it.each(['igot-global', 'PartnerWithUs', 'HelpCenter', '', null, undefined])('does not take %p for a page route', segment => {
    expect(isPageRoute(segment)).toBe(false);
  });
});
