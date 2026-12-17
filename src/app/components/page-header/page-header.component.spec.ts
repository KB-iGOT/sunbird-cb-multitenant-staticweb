import { PageHeaderComponent } from './page-header.component';

describe('PageHeaderComponent', () => {
  let component: PageHeaderComponent;

  const create = (header: any, fallbackLogo = 'fallback.svg'): PageHeaderComponent => {
    component = new PageHeaderComponent();
    component.header = header;
    component.fallbackLogo = fallbackLogo;
    component.companyName = 'Karmayogi Bharat';
    component.ngOnChanges();
    return component;
  };

  it('keeps the active navigation items of the types it renders', () => {
    create({
      navigation: [
        { label: 'Home' },
        { label: 'About', type: 'scroll', sectionId: 'about' },
        { label: 'Hidden', type: 'scroll', active: false },
        { label: 'Language', type: 'language' },
        { label: 'Help', type: 'newTab', url: 'https://help.org' },
        { label: 'Phone', type: 'copy', copyText: '123' },
        { label: 'Docs', type: 'link', url: '/docs' },
        { label: 'Partner', type: 'page', url: 'partner-with-us' },
      ],
    });

    expect(component.navItems.map(item => item.label)).toEqual(['Home', 'About', 'Help', 'Phone', 'Docs', 'Partner']);
  });

  it('treats an empty navigation type as navigate', () => {
    create({ navigation: [{ label: 'Home', type: '' }] });

    expect(component.navItems.map(item => item.label)).toEqual(['Home']);
  });

  it('renders an empty header without a configuration', () => {
    create(null);

    expect(component.navItems).toEqual([]);
    expect(component.logoImage).toBe('');
    expect(component.logoLink).toEqual({ type: 'home' });
    expect(component.loginButton).toBeNull();
    expect(component.loginButtonStyle).toEqual({});
  });

  it('is sticky only when header.sticky is true', () => {
    expect(create({ sticky: true }).sticky).toBe(true);
    expect(create({ sticky: false }).sticky).toBe(false);
    expect(create({}).sticky).toBe(false);
    expect(create(null).sticky).toBe(false);
  });

  describe('logo', () => {
    it('uses the configured image and links it', () => {
      create({ logo: { image: 'logo.svg', link: '/home' } });

      expect(component.logoImage).toBe('logo.svg');
      expect(component.logoLink).toEqual({ url: '/home', type: 'navigate' });
    });

    it('falls back to the fallback logo, linked to the landing page, without a link', () => {
      create({ logo: {} });

      expect(component.logoImage).toBe('fallback.svg');
      expect(component.logoLink).toEqual({ type: 'home' });
    });

    it('falls back to the fallback logo when the image is empty', () => {
      expect(create({ logo: { image: '', link: '' } }).logoImage).toBe('fallback.svg');
      expect(component.logoLink).toEqual({ type: 'home' });
    });

    it('is hidden when inactive', () => {
      expect(create({ logo: { active: false, image: 'logo.svg' } }).logoImage).toBe('');
    });
  });

  describe('login button', () => {
    it('uses the link as the url and navigates by default', () => {
      create({ loginButton: { text: 'Sign in', link: '/login', url: '/ignored' } });

      expect(component.loginButton).toEqual(expect.objectContaining({
        text: 'Sign in',
        url: '/login',
        type: 'navigate',
      }));
    });

    it('falls back to the url and keeps the configured type', () => {
      create({ loginButton: { text: 'Sign in', url: '/login', type: 'newTab' } });

      expect(component.loginButton).toEqual(expect.objectContaining({ url: '/login', type: 'newTab' }));
    });

    it('falls back to the url and navigates when link and type are empty', () => {
      create({ loginButton: { text: 'Sign in', link: '', url: '/login', type: '' } });

      expect(component.loginButton).toEqual(expect.objectContaining({ url: '/login', type: 'navigate' }));
    });

    it('is hidden when inactive or without text', () => {
      expect(create({ loginButton: { active: false, text: 'Sign in' } }).loginButton).toBeNull();
      expect(create({ loginButton: { link: '/login' } }).loginButton).toBeNull();
    });

    it('applies the configured colours', () => {
      create({ loginButton: { text: 'Sign in', backgroundColor: '#111', textColor: '#fff' } });

      expect(component.loginButtonStyle).toEqual({ 'background-color': '#111', color: '#fff' });
    });

    it('leaves the colours to the theme when none are configured', () => {
      expect(create({ loginButton: { text: 'Sign in' } }).loginButtonStyle).toEqual({});
    });
  });

  describe('menu', () => {
    it('toggles and closes the mobile menu', () => {
      create({});
      expect(component.menuOpen).toBe(false);

      component.toggleMenu();
      expect(component.menuOpen).toBe(true);

      component.toggleMenu();
      expect(component.menuOpen).toBe(false);

      component.toggleMenu();
      component.closeMenu();
      expect(component.menuOpen).toBe(false);
    });
  });
});
