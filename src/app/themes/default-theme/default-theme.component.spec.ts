import { HttpClient } from '@angular/common/http';
import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { WidgetContentLibService } from '@sunbird-cb/consumption';
import { readFileSync } from 'fs';
import { of, Subject, throwError } from 'rxjs';
import { EventService } from '../../services/event.service';
import { InitService } from '../../services/init.service';
import { AppTelemetryService } from '../../services/telemetry.service';
import { TenantService } from '../../services/tenant.service';
import { DefaultThemeComponent, withCourseRedirect } from './default-theme.component';

describe('DefaultThemeComponent', () => {
  let component: DefaultThemeComponent;
  let initService: any;
  let tenantService: any;
  let router: any;
  let route: any;
  let eventService: any;
  let telemetryService: any;
  let http: any;
  let logSpy: jest.SpyInstance;
  let errorSpy: jest.SpyInstance;

  const tenant = (content: any = {}): any => ({
    id: 'test-tenant',
    name: 'Test tenant',
    theme: {
      primaryColor: '#000000',
      secondaryColor: '#000000',
      backgroundColor: '#ffffff',
      textColor: '#000000',
    },
    branding: {
      logo: '/logo.svg',
      favicon: '/favicon.ico',
      companyName: 'Test tenant',
    },
    navigation: [],
    content: {
      title: 'Test title',
      subtitle: 'Test subtitle',
      heroImage: '',
      description: '',
      ctaButton: '',
      features: [],
      statistics: [{ value: '100+', label: 'Learners' }],
      ...content,
    },
    contact: { phone: '', email: '', address: '' },
  });

  const build = (): DefaultThemeComponent => {
    component = new DefaultThemeComponent(
      tenantService,
      initService,
      router,
      route,
      eventService,
      telemetryService,
      http
    );
    return component;
  };

  /** Creates the component and runs ngOnInit, after letting the test adjust the tenant. */
  const init = (configure: (config: any) => void = () => undefined): DefaultThemeComponent => {
    const config = tenant();
    configure(config);
    initService.configDetails = config;
    build();
    component.ngOnInit();
    return component;
  };

  const clickEvent = (): any => ({ preventDefault: jest.fn() });

  const flushPromises = async (): Promise<void> => {
    for (let i = 0; i < 5; i++) {
      await Promise.resolve();
    }
  };

  beforeEach(() => {
    initService = {
      configDetails: tenant(),
      appConfig: { portalURL: 'https://example.com', telmetryUrl: 'https://example.com' },
    };
    tenantService = { applyTheme: jest.fn(), updateTitle: jest.fn(), updateFavicon: jest.fn() };
    router = { url: '/' };
    route = { snapshot: { paramMap: { get: jest.fn().mockReturnValue('tenant-id') } } };
    eventService = { dispatchChatbotEvent: jest.fn() };
    telemetryService = { raiseImpression: jest.fn() };
    http = { post: jest.fn() };
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    if (component) {
      component.ngOnDestroy();
    }
    localStorage.clear();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('initialisation', () => {
    it('applies the tenant theme, title and favicon and raises an impression', () => {
      init();

      expect(component.id).toBe('tenant-id');
      expect(route.snapshot.paramMap.get).toHaveBeenCalledWith('id');
      expect(component.loading).toBe(false);
      expect(component.baseURl).toBe('https://example.com');
      expect(tenantService.applyTheme).toHaveBeenCalledWith(initService.configDetails.theme);
      expect(tenantService.updateTitle).toHaveBeenCalledWith('Test title');
      expect(tenantService.updateFavicon).toHaveBeenCalledWith('/favicon.ico');
      expect(telemetryService.raiseImpression).toHaveBeenCalledTimes(1);
    });

    it('still raises an impression without a tenant configuration', () => {
      initService.configDetails = null;
      build().ngOnInit();

      expect(component.tenant).toBeNull();
      expect(component.navItems).toEqual([]);
      expect(component.footer).toBeNull();
      expect(component.showChatbot).toBe(false);
      expect(tenantService.applyTheme).not.toHaveBeenCalled();
      expect(telemetryService.raiseImpression).toHaveBeenCalled();
    });

    it('reads the stored language in the constructor', () => {
      localStorage.setItem('lang', 'hin');

      expect(build().currentLanguage).toBe('hin');
    });

    it('defaults to English when no language is stored', () => {
      expect(build().currentLanguage).toBe('en');
    });

    it('adds the portal url to the first showcased courses strip', () => {
      init(config => {
        config.content.showcasedCourses = {
          stripWidgetData: { strips: [{ stripConfig: { cardSize: 'm' } }] },
        };
      });

      expect((component.tenant as any).content.showcasedCourses.stripWidgetData.strips[0].stripConfig).toEqual({
        cardSize: 'm',
        publicCard: { baseUrl: 'https://example.com' },
      });
    });

    it.each([
      ['no strips', { stripWidgetData: { strips: [] } }],
      ['a strip without a config', { stripWidgetData: { strips: [{}] } }],
      ['no strip data', {}],
    ])('leaves the showcased courses alone with %s', (_case, showcasedCourses) => {
      init(config => {
        config.content.showcasedCourses = showcasedCourses;
      });

      expect((component.tenant as any).content.showcasedCourses).toEqual(showcasedCourses);
    });

    it('fills missing slider banner sizes from the largest available banner', () => {
      init(config => {
        config.content.sliderData = {
          sliders: [{ banners: { l: '/l.png', xs: '/xs.png' } }, { banners: {} }, {}],
        };
      });
      const sliders = (component.tenant as any).content.sliderData.sliders;

      expect(sliders[0].banners).toEqual({
        xs: '/xs.png',
        s: '/l.png',
        m: '/l.png',
        l: '/l.png',
        xl: '/l.png',
        xxl: '/l.png',
      });
      expect(sliders[1].banners).toEqual({});
      expect(sliders[2].banners).toBeUndefined();
    });
  });

  describe('showcased course redirection', () => {
    const content = { identifier: 'do_1', batchId: 'b1', publicCard: { baseUrl: 'https://example.com' } };
    const urlData = { url: '/app/toc/do_1/overview', queryParams: { batchId: 'b1' } };
    let shared: any;
    let open: jest.SpyInstance;

    const click = (courseRedirectUrl: any, course: any = content): Promise<any> => {
      initService.configDetails = tenant({ showcasedCourses: { courseRedirectUrl } });
      return withCourseRedirect(shared, initService).getResourseLink(course);
    };

    beforeEach(() => {
      shared = { getResourseLink: jest.fn().mockResolvedValue(urlData), telemetryData: new Subject() };
      open = jest.spyOn(window, 'open').mockReturnValue(null);
    });

    it.each([
      ['https://learn.example.com/{identifier}', 'do_1', 'https://learn.example.com/do_1'],
      ['/toc/{identifier}?id={identifier}&from=home', 'do_2', 'https://example.com/toc/do_2?id=do_2&from=home'],
      ['/toc/{identifier}', 'do 3/x', 'https://example.com/toc/do%203%2Fx'],
      [' https://learn.example.com/all ', 'do_1', 'https://learn.example.com/all'],
    ])('opens %s for course %s', async (url, identifier, expected) => {
      await expect(click(url, { ...content, identifier })).resolves.toBe(urlData);

      expect(open.mock.calls).toEqual([[expected, '_blank', 'noopener']]);
      expect(shared.getResourseLink).toHaveBeenCalledWith({ ...content, identifier, publicCard: undefined });
    });

    it.each([
      [undefined], [null], [''], ['   '], [{ url: '/c' }], ['javascript:alert(1)'], ['ftp://example.com/{identifier}'],
      ['https://exa mple.com/{identifier}'], ['/c/{courseId}'],
    ])('keeps the existing redirection with %p', async url => {
      await expect(click(url)).resolves.toBe(urlData);

      expect(open).not.toHaveBeenCalled();
      expect(shared.getResourseLink.mock.calls[0][0]).toBe(content);
    });

    it.each([
      ['no configuration', undefined],
      ['a null configuration', null],
      ['no content', {}],
      ['a null content', { content: null }],
      ['no showcasedCourses', { content: {} }],
      ['a null showcasedCourses', { content: { showcasedCourses: null } }],
      ['no courseRedirectUrl key', { content: { showcasedCourses: { title: 'Courses' } } }],
    ])('keeps the existing redirection with %s', async (_case, configDetails) => {
      initService.configDetails = configDetails;

      await expect(withCourseRedirect(shared, initService).getResourseLink(content)).resolves.toBe(urlData);

      expect(open).not.toHaveBeenCalled();
      expect(shared.getResourseLink.mock.calls[0][0]).toBe(content);
    });

    it.each([[undefined], [null], [{}], [{ identifier: '' }]])(
      'keeps the existing redirection when the course is %p', async course => {
        initService.configDetails = tenant({ showcasedCourses: { courseRedirectUrl: '/c/{identifier}' } });

        await withCourseRedirect(shared, initService).getResourseLink(course);

        expect(open).not.toHaveBeenCalled();
        expect(shared.getResourseLink.mock.calls).toEqual([[course]]);
      });

    it.each([
      ['appConfig', undefined],
      ['portalURL', {}],
    ])('without %s, opens absolute urls and keeps the existing redirection for relative ones', async (_case, appConfig) => {
      initService.appConfig = appConfig;

      await click('/c/{identifier}');
      expect(open).not.toHaveBeenCalled();
      expect(shared.getResourseLink.mock.calls[0][0]).toBe(content);

      await click('https://learn.example.com/{identifier}');
      expect(open.mock.calls).toEqual([['https://learn.example.com/do_1', '_blank', 'noopener']]);
    });

    it('initialises without an appConfig', () => {
      initService.appConfig = undefined;

      expect(() => init()).not.toThrow();
      expect(component.loading).toBe(false);
    });

    it('passes the remaining arguments on to the library', async () => {
      initService.configDetails = tenant({ showcasedCourses: { courseRedirectUrl: '/c/{identifier}' } });

      await withCourseRedirect(shared, initService).getResourseLink(content, [], true, { identifier: 'base' }, 'ml_1');

      expect(shared.getResourseLink)
        .toHaveBeenCalledWith({ ...content, publicCard: undefined }, [], true, { identifier: 'base' }, 'ml_1');
      // the clicked course is also sent to telemetry, so it must not be changed
      expect(content.publicCard).toEqual({ baseUrl: 'https://example.com' });
    });

    it('is provided inside the default theme only', async () => {
      initService.configDetails = tenant({ showcasedCourses: { courseRedirectUrl: '/c/{identifier}' } });
      TestBed.configureTestingModule({
        declarations: [DefaultThemeComponent],
        providers: [
          { provide: WidgetContentLibService, useValue: shared },
          { provide: InitService, useValue: initService },
          { provide: TenantService, useValue: tenantService },
          { provide: Router, useValue: router },
          { provide: ActivatedRoute, useValue: route },
          { provide: EventService, useValue: eventService },
          { provide: AppTelemetryService, useValue: telemetryService },
          { provide: HttpClient, useValue: http },
        ],
      }).overrideComponent(DefaultThemeComponent, { set: { template: '' } });
      const injector = TestBed.createComponent(DefaultThemeComponent).debugElement.injector;

      await injector.get(WidgetContentLibService).getResourseLink(content);

      expect(open).toHaveBeenCalledWith('https://example.com/c/do_1', '_blank', 'noopener');
      expect(TestBed.inject(WidgetContentLibService)).toBe(shared);
    });

    it('leaves the service shared by the other themes untouched', () => {
      const original = shared.getResourseLink;
      const scoped = withCourseRedirect(shared, initService);

      expect(shared.getResourseLink).toBe(original);
      expect((scoped as any).telemetryData).toBe(shared.telemetryData);
    });
  });

  describe('logo', () => {
    it('applies normalized logo dimensions from branding', () => {
      init(config => {
        Object.assign(config.branding, { height: '50px;', width: ' 200px ' });
      });

      expect(component.logoHeight).toBe('50px');
      expect(component.logoWidth).toBe('200px');
    });

    it('falls back independently for invalid logo dimensions', () => {
      init(config => {
        Object.assign(config.branding, { height: 'invalid', width: '200px' });
      });

      expect(component.logoHeight).toBeNull();
      expect(component.logoWidth).toBe('200px');
    });

    it('ignores logo dimensions that are not strings or are empty', () => {
      init(config => {
        Object.assign(config.branding, { height: 50, width: ' ; ' });
      });

      expect(component.logoHeight).toBeNull();
      expect(component.logoWidth).toBeNull();
    });
  });

  describe('Jago chatbot', () => {
    it('is shown when the form configuration enables it', () => {
      init(config => {
        config.jagochatbot = { enabled: 'true' };
      });

      expect(component.showChatbot).toBe(true);
    });

    it.each([
      ['the jagochatbot block is missing', undefined],
      ['enabled is "false"', { enabled: 'false' }],
      ['enabled is false', { enabled: false }],
      ['enabled is not set', { apiUrl: 'https://chat.example.com' }],
    ])('stays hidden when %s', (_case, jagochatbot) => {
      init(config => {
        config.jagochatbot = jagochatbot;
      });

      expect(component.showChatbot).toBe(false);
    });
  });

  describe('statistics', () => {
    it('converts a statistic count into a percentage capped at 100', () => {
      init();

      expect(component.getCountryPercentage('30')).toBe(50);
      expect(component.getCountryPercentage('120')).toBe(100);
    });
  });

  describe('photo gallery', () => {
    it('keeps the photo gallery centered across the complete mobile breakpoint', () => {
      const stylesheet = readFileSync(`${__dirname}/default-theme.component.scss`, 'utf8');
      const mobileStart = stylesheet.indexOf('@media (max-width: 767.98px)');
      const mobileEnd = stylesheet.indexOf('/**', mobileStart);
      const mobileStyles = stylesheet.slice(mobileStart, mobileEnd);

      expect(mobileStart).toBeGreaterThan(-1);
      expect(mobileStyles).toMatch(/\.photo-gallery-grid\s*{\s*row-gap:\s*1rem;\s*column-gap:\s*0;\s*}/);
      expect(mobileStyles).toMatch(
        /\.gallery-resonsive\s*{[\s\S]*?grid-column:\s*1\s*\/\s*-1;[\s\S]*?width:\s*calc\(100%\s*-\s*2rem\);[\s\S]*?margin-right:\s*auto;[\s\S]*?margin-left:\s*auto;/
      );
    });

    it('uses the default gallery decoration when none is configured', () => {
      init();

      expect(component.galleryDecoration).toEqual({
        active: true,
        patternImage: '/assets/images/gallery-dots.svg',
        circleStyle: { 'background-color': '#039349', opacity: '0.0994' },
      });
    });

    it('applies the gallery decoration from the form configuration', () => {
      init(config => {
        config.content.photoGallery = {
          decoration: { active: false, patternImage: '', circleColor: '#ff0000', circleOpacity: '0.5' },
        };
      });

      expect(component.galleryDecoration).toEqual({
        active: false,
        patternImage: '',
        circleStyle: { 'background-color': '#ff0000', opacity: '0.5' },
      });
    });

    it('uses the default pattern when it is null', () => {
      init(config => {
        config.content.photoGallery = { decoration: { patternImage: null } };
      });

      expect(component.galleryDecoration.patternImage).toBe('/assets/images/gallery-dots.svg');
    });

    it.each([[1.5], [-0.1], ['abc']])('falls back to the default circle opacity for %p', circleOpacity => {
      init(config => {
        config.content.photoGallery = { decoration: { circleOpacity } };
      });

      expect(component.galleryDecoration.circleStyle.opacity).toBe('0.0994');
    });
  });

  describe('title accents', () => {
    const sections = ['photoGallery', 'trainingPrograms', 'internationalTraining', 'partners', 'showcasedCourses'];

    it('uses the default vertical accent on the left for every section', () => {
      init();

      sections.forEach(section => {
        expect(component.titleAccents[section]).toEqual({
          position: 'left',
          rotate: false,
          active: true,
          image: '/assets/images/tricolor-border.svg',
          barStyle: { width: '12px', height: '96px' },
          imageStyle: { width: '12px', height: '96px' },
        });
      });
    });

    it('prefers the section accent over the content level accent', () => {
      init(config => {
        config.content.titleAccent = { position: 'top', length: 200 };
        config.content.partners = { titleAccent: { image: '/partners.svg', thickness: 8 } };
      });

      expect(component.titleAccents.partners).toEqual(expect.objectContaining({
        position: 'top',
        image: '/partners.svg',
        barStyle: { width: '200px', height: '8px' },
      }));
      expect(component.titleAccents.trainingPrograms).toEqual(expect.objectContaining({
        position: 'top',
        image: '/assets/images/tricolor-border-horizontal.svg',
        barStyle: { width: '200px', height: '12px' },
      }));
    });

    it('swaps the image axes and orientation when the accent is rotated', () => {
      init(config => {
        config.content.trainingPrograms = { titleAccent: { rotate: 'true' } };
        config.content.partners = { titleAccent: { rotate: true, position: 'top' } };
      });

      expect(component.titleAccents.trainingPrograms).toEqual(expect.objectContaining({
        position: 'left',
        rotate: true,
        image: '/assets/images/tricolor-border-horizontal.svg',
        barStyle: { width: '12px', height: '96px' },
        imageStyle: { width: '96px', height: '12px' },
      }));
      expect(component.titleAccents.partners).toEqual(expect.objectContaining({
        position: 'top',
        rotate: true,
        image: '/assets/images/tricolor-border.svg',
        barStyle: { width: '96px', height: '12px' },
        imageStyle: { width: '12px', height: '96px' },
      }));
    });

    it('falls back to the defaults for invalid or empty values', () => {
      init(config => {
        config.content.titleAccent = { image: '/global.svg' };
        config.content.partners = {
          titleAccent: { position: 'diagonal', length: -5, thickness: 'abc', image: '', active: null },
        };
      });

      expect(component.titleAccents.partners).toEqual(expect.objectContaining({
        position: 'left',
        active: true,
        image: '/global.svg',
        barStyle: { width: '12px', height: '96px' },
      }));
    });

    it('can be switched off per section', () => {
      init(config => {
        config.content.showcasedCourses = { titleAccent: { active: false } };
      });

      expect(component.titleAccents.showcasedCourses.active).toBe(false);
      expect(component.titleAccents.partners.active).toBe(true);
    });
  });

  describe('login button', () => {
    it('leaves the colours to the theme when none are configured', () => {
      expect(init().loginButtonStyle).toEqual({});
    });

    it('applies the configured colours directly and as custom properties', () => {
      init(config => {
        config.content.loginButton = { backgroundColor: '#111111', textColor: '#ffffff' };
      });

      expect(component.loginButtonStyle).toEqual({
        '--login-btn-bg': '#111111',
        'background-color': '#111111',
        '--login-btn-color': '#ffffff',
        color: '#ffffff',
      });
    });
  });

  describe('footer', () => {
    it('is hidden when no image is configured', () => {
      init(config => {
        config.footer = { height: 80 };
      });

      expect(component.footer).toBeNull();
      expect(component.footerImageStyle).toEqual({});
    });

    it('is hidden when it is not active', () => {
      init(config => {
        config.footer = { active: false, image: '/footer.png' };
      });

      expect(component.footer).toBeNull();
    });

    it('prefers the root footer over the content footer and applies its sizing', () => {
      init(config => {
        config.footer = { image: '/root.png', height: '80', fit: 'cover', align: 'left' };
        config.content.footer = { image: '/content.png' };
      });

      expect(component.footer!.image).toBe('/root.png');
      expect(component.footerImageStyle).toEqual({
        height: '80px',
        'object-fit': 'cover',
        'object-position': 'left center',
      });
    });

    it('falls back to the content footer for older configurations', () => {
      init(config => {
        config.content.footer = { image: '/content.png' };
      });

      expect(component.footer!.image).toBe('/content.png');
      expect(component.footerImageStyle).toEqual({});
    });

    it('centres and contains the image when fit and align are missing or unknown', () => {
      init(config => {
        config.footer = { image: '/footer.png', height: 60, align: 'diagonal' };
      });
      expect(component.footerImageStyle).toEqual({
        height: '60px',
        'object-fit': 'contain',
        'object-position': 'center center',
      });

      init(config => {
        config.footer = { image: '/footer.png', height: 60 };
      });
      expect(component.footerImageStyle['object-position']).toBe('center center');
    });
  });

  describe('navigation', () => {
    const navigation = [
      { label: 'Home', url: 'https://example.com' },
      { label: 'About', type: 'SCROLL', url: '#about' },
      { label: 'Email', type: 'copy', copyText: 'help@example.com', copiedLabel: 'Done' },
      { label: 'Language' },
      { label: 'Other', type: 'unknown', url: '/other', newTab: false },
      { label: 'Adi', type: 'adikarmayogiLanguage' },
      { type: 'link', icon: 'home' },
      { label: 'Hidden 1', active: false },
      { label: 'Hidden 2', enable: false },
      { label: 'Hidden 3', enabled: false },
      null,
    ];

    const initWithNavigation = (): DefaultThemeComponent => init(config => {
      config.navigation = navigation;
    });

    it('keeps only the enabled items and resolves their behaviour', () => {
      const items = initWithNavigation().navItems;

      expect(items.map(item => item.label)).toEqual(['Home', 'About', 'Email', 'Language', 'Other', 'Adi', '']);
      expect(items.map(item => item.type)).toEqual([
        'link', 'scroll', 'copy', 'language', 'link', 'adikarmayogiLanguage', 'link',
      ]);
    });

    it('fills in defaults for missing fields', () => {
      const items = initWithNavigation().navItems;
      const [home, about, email, language, other] = items;

      expect(home).toEqual(expect.objectContaining({
        icon: '',
        newTab: true,
        copyText: 'Home',
        copiedLabel: 'Copied!',
      }));
      expect(about.sectionId).toBe('about');
      expect(email).toEqual(expect.objectContaining({ copyText: 'help@example.com', copiedLabel: 'Done' }));
      expect(language.url).toBe('');
      expect(other.newTab).toBe(false);
      expect(items[6]).toEqual(expect.objectContaining({ label: '', icon: 'home', copyText: '', sectionId: '' }));
    });

    it('handles a missing navigation list', () => {
      init(config => {
        delete config.navigation;
      });

      expect(component.navItems).toEqual([]);
    });

    it('ignores the object form of navigation used by the MyBharat header', () => {
      init(config => {
        config.navigation = { active: true, items: [{ label: 'Home', type: 'scroll', sectionId: 'hero' }] };
      });

      expect(component.navItems).toEqual([]);
    });

        it('scrolls to the configured section', () => {
      const [, about] = initWithNavigation().navItems;
      const section: any = document.createElement('section');
      section.id = 'about';
      section.scrollIntoView = jest.fn();
      document.body.append(section);
      const event = clickEvent();

      component.onNavClick(about, event);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(section.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
      section.remove();
    });

    it('does nothing when the scroll target does not exist or is empty', () => {
      initWithNavigation();
      const event = clickEvent();

      expect(() => component.onNavClick({ ...component.navItems[1], sectionId: 'missing' }, event)).not.toThrow();
      expect(() => component.onNavClick({ ...component.navItems[1], sectionId: '' }, event)).not.toThrow();
      expect(event.preventDefault).toHaveBeenCalledTimes(2);
    });

    it('lets the browser follow links with a url', () => {
      initWithNavigation();
      const event = clickEvent();

      component.onNavClick(component.navItems[0], event);

      expect(event.preventDefault).not.toHaveBeenCalled();
    });

    it('prevents navigation for links without a url', () => {
      initWithNavigation();
      const event = clickEvent();

      component.onNavClick(component.navItems[3], event);

      expect(event.preventDefault).toHaveBeenCalled();
    });

    describe('copy', () => {
      const mockClipboard = (writeText: jest.Mock): void => {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      };

      beforeEach(() => {
        jest.useFakeTimers();
      });

      afterEach(() => {
        Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
        delete (document as any).execCommand;
      });

      it('copies the text and shows the copied label for two seconds', async () => {
        const writeText = jest.fn().mockResolvedValue(undefined);
        mockClipboard(writeText);
        initWithNavigation();
        const email = component.navItems[2];
        const event = clickEvent();

        component.onNavClick(email, event);
        await flushPromises();

        expect(event.preventDefault).toHaveBeenCalled();
        expect(writeText).toHaveBeenCalledWith('help@example.com');
        expect(component.copiedNav).toBe(email);

        jest.advanceTimersByTime(1999);
        expect(component.copiedNav).toBe(email);
        jest.advanceTimersByTime(1);
        expect(component.copiedNav).toBeNull();
      });

      it('falls back to execCommand when the clipboard api is missing', async () => {
        const execCommand = jest.fn().mockReturnValue(true);
        (document as any).execCommand = execCommand;
        initWithNavigation();

        component.onNavClick(component.navItems[2], clickEvent());
        await flushPromises();

        expect(execCommand).toHaveBeenCalledWith('copy');
        expect(document.querySelector('textarea')).toBeNull();
        expect(component.copiedNav).toBe(component.navItems[2]);
      });

      it('does not confirm the copy when the browser refuses it', async () => {
        (document as any).execCommand = jest.fn().mockReturnValue(false);
        initWithNavigation();

        component.onNavClick(component.navItems[2], clickEvent());
        await flushPromises();

        expect(component.copiedNav).toBeNull();
      });

      it('does nothing when there is no text to copy', async () => {
        const writeText = jest.fn().mockResolvedValue(undefined);
        mockClipboard(writeText);
        initWithNavigation();

        component.onNavClick({ ...component.navItems[2], copyText: '' }, clickEvent());
        await flushPromises();

        expect(writeText).not.toHaveBeenCalled();
        expect(component.copiedNav).toBeNull();
      });
    });
  });

  describe('language switch', () => {
    it('stores the language and raises a telemetry interact event', () => {
      init();

      component.languageChange({ target: { value: 'xx' } });

      expect(component.currentLanguage).toBe('xx');
      expect(localStorage.getItem('lang')).toBe('xx');
      expect(eventService.dispatchChatbotEvent).toHaveBeenCalledWith(expect.objectContaining({
        data: expect.objectContaining({
          edata: { type: 'click', id: 'xx', subType: 'language-toggle' },
          mode: 'view',
        }),
        pageContext: { pageId: '/', module: 'Landing Page' },
        to: 'Telemetry',
      }));
    });

    it('redirects to the telemetry url for English', () => {
      init();

      component.languageChange({ target: { value: 'en' } });

      expect(logSpy).toHaveBeenLastCalledWith('https://example.com/#/');
    });

    it.each(['hi', 'ta', 'be', 'ka', 'mr'])('redirects to the %s subdomain', language => {
      init();

      component.languageChange({ target: { value: language } });

      expect(logSpy).toHaveBeenLastCalledWith(`${globalThis.location.protocol}//${language}.example.com/#/`);
      expect(logSpy).toHaveBeenCalledWith('subdomain', `${language}.example.com`);
    });

    it('throws when the telemetry url is missing', () => {
      init();
      initService.appConfig.telmetryUrl = undefined;

      expect(() => component.languageChange({ target: { value: 'en' } })).toThrow();
    });

    it('builds a subdomain without stray dots', () => {
      init();

      expect(component.addSubdomain('hi.', '.example.com')).toBe('hi.example.com');
    });
  });

  describe('partners carousel', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    it('does not start without partner logos', () => {
      init();

      component.ngAfterViewInit();

      expect((component as any).carouselInterval).toBeUndefined();
    });

    it('does not start without a tenant', () => {
      initService.configDetails = null;
      build().ngOnInit();

      component.ngAfterViewInit();

      expect((component as any).carouselInterval).toBeUndefined();
    });

    it('moves every five seconds and resets after the original logos', () => {
      init(config => {
        config.content.partners = { logos: [{}, {}] };
      });
      const track = document.createElement('div');
      component.carouselTrack = new ElementRef(track);

      component.ngAfterViewInit();

      jest.advanceTimersByTime(5000);
      expect(track.style.transform).toBe('translateX(-140px)');

      jest.advanceTimersByTime(5000);
      expect(track.style.transform).toBe('translateX(-280px)');

      jest.advanceTimersByTime(800);
      expect(track.style.transition).toBe('none');
      expect(track.style.transform).toBe('translateX(0px)');

      jest.advanceTimersByTime(50);
      expect(track.style.transition).toBe('transform 0.8s ease-in-out');
    });

    it('keeps counting without a track', () => {
      init(config => {
        config.content.partners = { logos: [{}] };
      });
      component.carouselTrack = undefined as any;

      component.ngAfterViewInit();
      jest.advanceTimersByTime(5000);

      expect((component as any).currentIndex).toBe(1);
    });

    it('skips the reset when the track goes away during the transition', () => {
      init(config => {
        config.content.partners = { logos: [{}] };
      });
      const track = document.createElement('div');
      component.carouselTrack = new ElementRef(track);

      component.ngAfterViewInit();
      jest.advanceTimersByTime(5000);
      component.carouselTrack = undefined as any;
      jest.advanceTimersByTime(800);

      expect(track.style.transform).toBe('translateX(-140px)');
      expect((component as any).currentIndex).toBe(1);
    });

    it('skips re-enabling the transition when the track goes away after the reset', () => {
      init(config => {
        config.content.partners = { logos: [{}] };
      });
      const track = document.createElement('div');
      component.carouselTrack = new ElementRef(track);

      component.ngAfterViewInit();
      jest.advanceTimersByTime(5800);
      component.carouselTrack = undefined as any;
      jest.advanceTimersByTime(50);

      expect(track.style.transition).toBe('none');
    });
  });

  describe('destroy', () => {
    it('clears the carousel interval and the copied label timeout', () => {
      init();
      const clearIntervalSpy = jest.spyOn(globalThis, 'clearInterval');
      const clearTimeoutSpy = jest.spyOn(globalThis, 'clearTimeout');
      (component as any).carouselInterval = 123;
      (component as any).copiedTimeout = 456;

      component.ngOnDestroy();

      expect(clearIntervalSpy).toHaveBeenCalledWith(123);
      expect(clearTimeoutSpy).toHaveBeenCalledWith(456);
    });

    it('has nothing to clear when nothing was started', () => {
      init();
      const clearIntervalSpy = jest.spyOn(globalThis, 'clearInterval');
      const clearTimeoutSpy = jest.spyOn(globalThis, 'clearTimeout');

      component.ngOnDestroy();

      expect(clearIntervalSpy).not.toHaveBeenCalled();
      expect(clearTimeoutSpy).not.toHaveBeenCalled();
    });
  });

  describe('page translation', () => {
    let container: HTMLElement;

    beforeEach(() => {
      // jsdom has no layout, so every element would otherwise look invisible
      jest.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
      init();
      document.body.innerHTML = '';
      container = document.createElement('div');
      container.innerHTML = `
        <p id="greeting">  Hello  </p>
        <p id="farewell">Goodbye</p>
        <a id="link">Link text</a>
        <script>var code = 1;</script>
        <span id="skipped" data-no-translate>Brand</span>
        <span id="hidden" style="display: none">Hidden</span>
        <span id="invisible" style="visibility: hidden">Invisible</span>
      `;
      document.body.append(container);
      http.post.mockImplementation((_url: string, body: any) =>
        of({ translated_text: `${body.target_language}:${body.text}` })
      );
    });

    afterEach(() => {
      container.remove();
    });

    const text = (id: string): string | null => document.getElementById(id)!.textContent;

    it('translates visible text and keeps the surrounding whitespace', async () => {
      await component.onLanguageChange({ target: { value: 'hin' } });

      expect(text('greeting')).toBe('  hin:Hello  ');
      expect(text('farewell')).toBe('hin:Goodbye');
      expect(component.currentLanguage).toBe('hin');
      expect(localStorage.getItem('lang')).toBe('hin');
      expect(component.isTranslating).toBe(false);
      expect(http.post).toHaveBeenCalledWith(component.translationApiUrl, {
        text: 'Hello',
        source_language: 'eng',
        target_language: 'hin',
      });
    });

    it('skips links, scripts, excluded, hidden and unlaid elements', async () => {
      const rects = jest.spyOn(Element.prototype, 'getClientRects');
      rects.mockImplementation(function (this: Element) {
        return (this.id === 'farewell' ? [] : [{}]) as unknown as DOMRectList;
      });

      await component.onLanguageChange('hin');

      expect(text('link')).toBe('Link text');
      expect(text('skipped')).toBe('Brand');
      expect(text('hidden')).toBe('Hidden');
      expect(text('invisible')).toBe('Invisible');
      expect(text('farewell')).toBe('Goodbye');
      expect(http.post).toHaveBeenCalledTimes(1);
    });

    it('restores the original English text', async () => {
      await component.onLanguageChange('hin');
      await component.onLanguageChange('eng');

      expect(text('greeting')).toBe('  Hello  ');
      expect(text('farewell')).toBe('Goodbye');
      expect(component.isTranslating).toBe(false);
    });

    it('skips restoring text that left the page', async () => {
      await component.onLanguageChange('hin');
      const farewell = document.getElementById('farewell')!;
      const node = farewell.firstChild!;
      farewell.remove();

      await component.onLanguageChange('eng');

      expect(node.nodeValue).toBe('hin:Goodbye');
      expect(text('greeting')).toBe('  Hello  ');
    });

    it('translates from the original text when switching between languages', async () => {
      await component.onLanguageChange('hin');
      await component.onLanguageChange('sat');

      expect(text('farewell')).toBe('sat:Goodbye');
      expect(http.post).toHaveBeenCalledWith(component.translationApiUrl, expect.objectContaining({
        text: 'Goodbye',
        target_language: 'sat',
      }));
    });

    it('reuses cached translations', async () => {
      await component.onLanguageChange('hin');
      await component.onLanguageChange('eng');
      http.post.mockClear();

      await component.onLanguageChange('hin');

      expect(http.post).not.toHaveBeenCalled();
      expect(text('farewell')).toBe('hin:Goodbye');
    });

    it('keeps the original text when the api fails or returns nothing', async () => {
      http.post.mockImplementation((_url: string, body: any) =>
        body.text === 'Hello' ? throwError(() => new Error('boom')) : of({ translated_text: '' })
      );

      await component.onLanguageChange('hin');

      expect(text('greeting')).toBe('  Hello  ');
      expect(text('farewell')).toBe('Goodbye');
      expect(component.isTranslating).toBe(false);
      expect(errorSpy).toHaveBeenCalledTimes(2);
    });

    it('treats a missing response as a failure', async () => {
      http.post.mockReturnValue(of(undefined));

      await component.onLanguageChange('hin');

      expect(text('farewell')).toBe('Goodbye');
      expect(errorSpy).toHaveBeenCalled();
    });

    it('skips text that left the page before its turn', async () => {
      container.innerHTML = '<p id="one">One</p><p id="two">Two</p><p id="three">Three</p><p id="four">Four</p>';
      http.post.mockImplementation((_url: string, body: any) => {
        if (body.text === 'One') {
          document.getElementById('four')!.remove();
        }
        return of({ translated_text: `hin:${body.text}` });
      });

      await component.onLanguageChange('hin');

      expect(text('one')).toBe('hin:One');
      expect(text('three')).toBe('hin:Three');
      expect(http.post).toHaveBeenCalledTimes(3);
    });

    it('ignores responses that arrive after the language changed again', async () => {
      const response = new Subject<any>();
      http.post.mockReturnValue(response.asObservable());

      const pending = component.onLanguageChange('hin');
      expect(component.isTranslating).toBe(true);

      await component.onLanguageChange('eng');
      response.next({ translated_text: 'late' });
      response.complete();
      await pending;

      expect(text('greeting')).toBe('  Hello  ');
      expect(text('farewell')).toBe('Goodbye');
      expect(component.isTranslating).toBe(false);
    });
  });
});
