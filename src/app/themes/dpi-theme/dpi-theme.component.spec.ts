import { DPI_SECTION_TYPES, DpiThemeComponent } from './dpi-theme.component';

jest.mock('@sunbird-cb/consumption', () => ({ SlidersLibModule: jest.fn() }));

const buildConfig = (): any => ({
  id: 'igot-global',
  name: 'iGOT Karmayogi',
  themeName: 'dpi',
  theme: {
    themeName: 'theme-navy',
    primaryColor: '#1E4BA0',
    headingColor: '#1F2A4D',
    accentColor: '',
    fontFamily: 'sans-serif',
  },
  branding: { logo: 'logo.svg', favicon: 'favicon.ico', companyName: 'Karmayogi Bharat' },
  header: { active: true, navigation: [] },
  footer: { active: true },
  sections: [
    { sectionId: 'hero', sectionType: 'heroBanner', active: true },
    { sectionId: 'about', sectionType: 'imageCollageWithText', active: true },
    { sectionId: 'capabilities', sectionType: 'orbitCarousel', active: true },
    { sectionId: 'userJourney', sectionType: 'stepTimeline', active: true },
    { sectionId: 'benefits', sectionType: 'featureCards', active: true },
    { sectionId: 'testimonials', sectionType: 'testimonialCarousel', active: true },
    { sectionId: 'partners', sectionType: 'logoStrip', active: true },
  ],
});

describe('DpiThemeComponent', () => {
  let component: DpiThemeComponent;
  let initService: any;
  let tenantService: any;
  let telemetry: any;
  let warn: jest.SpyInstance;

  const create = (config: any): DpiThemeComponent => {
    initService = { configDetails: config };
    component = new DpiThemeComponent(initService, tenantService, telemetry);
    component.ngOnInit();
    return component;
  };

  const fontLinks = (): HTMLLinkElement[] =>
    Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[id^="page-font-"]'));

  beforeEach(() => {
    tenantService = { applyTheme: jest.fn(), updateTitle: jest.fn(), updateFavicon: jest.fn() };
    telemetry = { raiseImpression: jest.fn() };
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    fontLinks().forEach(link => link.remove());
    warn.mockRestore();
  });

  it('renders the section types it has a component for', () => {
    expect(DPI_SECTION_TYPES).toEqual([
      'heroBanner',
      'imageCollageWithText',
      'orbitCarousel',
      'stepTimeline',
      'featureCards',
      'testimonialCarousel',
      'logoStrip',
    ]);
  });

  it('keeps every active section in order', () => {
    const config = buildConfig();

    create(config);

    expect(component.config).toBe(config);
    expect(component.sections).toEqual(config.sections);
    expect(warn).not.toHaveBeenCalled();
  });

  it('skips inactive sections and section types it has no component for', () => {
    const config = buildConfig();
    config.sections[1].active = false;
    config.sections.push({ sectionId: 'other', sectionType: 'somethingNew', active: true });
    config.sections.push(null);

    create(config);

    expect(component.sections.map(section => section.sectionId)).toEqual([
      'hero', 'capabilities', 'userJourney', 'benefits', 'testimonials', 'partners',
    ]);
    expect(warn).toHaveBeenCalledWith('DPI theme: no component for sectionType "somethingNew" (other)');
  });

  it('exposes the set theme colours and font as css custom properties', () => {
    create(buildConfig());

    expect(component.themeStyle).toEqual({
      '--page-primary-color': '#1E4BA0',
      '--page-heading-color': '#1F2A4D',
      'font-family': 'sans-serif',
    });
  });

  it('applies the theme, title and favicon and raises an impression', () => {
    const config = buildConfig();

    create(config);

    expect(tenantService.applyTheme).toHaveBeenCalledWith(config.theme);
    expect(tenantService.updateTitle).toHaveBeenCalledWith('iGOT Karmayogi');
    expect(tenantService.updateFavicon).toHaveBeenCalledWith('favicon.ico');
    expect(telemetry.raiseImpression).toHaveBeenCalledTimes(1);
  });

  it('falls back to the company name, then the document title, for the page title', () => {
    const config = buildConfig();
    delete config.name;
    create(config);
    expect(tenantService.updateTitle).toHaveBeenLastCalledWith('Karmayogi Bharat');

    document.title = 'Fallback title';
    const bare = buildConfig();
    delete bare.name;
    delete bare.branding;
    create(bare);
    expect(tenantService.updateTitle).toHaveBeenLastCalledWith('Fallback title');
  });

  it('leaves the theme and favicon alone when they are not configured', () => {
    const config = buildConfig();
    delete config.theme;
    config.branding.favicon = '';

    create(config);

    expect(component.themeStyle).toEqual({});
    expect(tenantService.applyTheme).not.toHaveBeenCalled();
    expect(tenantService.updateFavicon).not.toHaveBeenCalled();
    expect(fontLinks()).toEqual([]);
  });

  it('renders nothing without a configuration but still raises an impression', () => {
    create(null);

    expect(component.config).toBeNull();
    expect(component.sections).toEqual([]);
    expect(component.themeStyle).toEqual({});
    expect(component.showChatbot).toBe(false);
    expect(component.headerActive).toBe(false);
    expect(component.footerActive).toBe(false);
    expect(tenantService.applyTheme).not.toHaveBeenCalled();
    expect(tenantService.updateTitle).not.toHaveBeenCalled();
    expect(telemetry.raiseImpression).toHaveBeenCalled();
  });

  it('shows the header and footer unless they are inactive', () => {
    create(buildConfig());
    expect(component.headerActive).toBe(true);
    expect(component.footerActive).toBe(true);

    const config = buildConfig();
    config.header.active = false;
    config.footer.active = false;
    create(config);
    expect(component.headerActive).toBe(false);
    expect(component.footerActive).toBe(false);
  });

  it('shows the chatbot only when it is enabled', () => {
    expect(create(buildConfig()).showChatbot).toBe(false);
    expect(create({ ...buildConfig(), jagochatbot: { enabled: 'true' } }).showChatbot).toBe(true);
    expect(create({ ...buildConfig(), jagochatbot: { enabled: 'false' } }).showChatbot).toBe(false);
  });

  it('tracks sections by their id, or their index', () => {
    create(buildConfig());

    expect(component.trackBySection(0, { sectionId: 'hero' } as any)).toBe('hero');
    expect(component.trackBySection(3, {} as any)).toBe('3');
  });

  describe('font', () => {
    const createWithFont = (fontFamily: string | undefined): void => {
      const config = buildConfig();
      config.theme.fontFamily = fontFamily;
      create(config);
    };

    it('loads the first family of the font from Google Fonts', () => {
      createWithFont('"Open Sans", sans-serif');

      const links = fontLinks();
      expect(links.length).toBe(1);
      expect(links[0].id).toBe('page-font-open-sans');
      expect(links[0].rel).toBe('stylesheet');
      expect(links[0].href).toBe(
        'https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;500;600;700&display=swap'
      );
      expect(component.themeStyle['font-family']).toBe('"Open Sans", sans-serif');
    });

    it('loads a font only once', () => {
      createWithFont("'Lato', serif");
      createWithFont('Lato');

      expect(fontLinks().length).toBe(1);
    });

    it.each([['sans-serif'], ['Serif, Arial'], [''], [undefined]])('loads nothing for %p', fontFamily => {
      createWithFont(fontFamily);

      expect(fontLinks()).toEqual([]);
    });
  });
  describe('sub-pages', () => {
    let scrollTo: jest.SpyInstance;

    const createOnPage = (config: any, page: unknown): DpiThemeComponent => {
      initService = { configDetails: config };
      const route: any = { snapshot: { data: { page } } };
      component = new DpiThemeComponent(initService, tenantService, telemetry, route);
      component.ngOnInit();
      return component;
    };

    const withPages = (): any => ({
      ...buildConfig(),
      helpCenter: { active: true, hero: { title: 'Help' } },
    });

    beforeEach(() => {
      scrollTo = jest.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    });

    afterEach(() => scrollTo.mockRestore());

    it.each(['helpcenter'])('opens %s at the top, with the same header and footer', page => {
      createOnPage(withPages(), page);

      expect(component.page).toBe(page);
      expect(scrollTo).toHaveBeenCalledWith(0, 0);
      expect(component.headerActive).toBe(true);
      expect(component.helpCenter).toEqual({ active: true, hero: { title: 'Help' } });
      expect(telemetry.raiseImpression).toHaveBeenCalled();
    });

    it('opens partner-with-us at the top when the tenant configures it', () => {
      createOnPage({ ...withPages(), partnerWithUs: { tittle: 'Partner with us' } }, 'partner-with-us');

      expect(component.page).toBe('partner-with-us');
      expect(scrollTo).toHaveBeenCalledWith(0, 0);
      expect(component.headerActive).toBe(true);
      expect(component.hasPartnerWithUs).toBe(true);
    });

    it('marks partner-with-us unavailable without its config', () => {
      createOnPage(withPages(), 'partner-with-us');

      expect(component.page).toBe('partner-with-us');
      expect(component.hasPartnerWithUs).toBe(false);
    });

    it('leaves out page configs that are switched off or missing', () => {
      const config = withPages();
      config.helpCenter.active = false;
      createOnPage(config, 'helpcenter');

      expect(component.page).toBe('helpcenter');
      expect(component.helpCenter).toBeNull();
    });

    it.each([['unknown'], [undefined]])('shows the landing page for route page %p', page => {
      createOnPage(withPages(), page);

      expect(component.page).toBeNull();
      expect(scrollTo).not.toHaveBeenCalled();
    });

    it('shows the landing page without a route', () => {
      create(withPages());

      expect(component.page).toBeNull();
      expect(component.sections.length).toBeGreaterThan(0);
    });
  });
});
