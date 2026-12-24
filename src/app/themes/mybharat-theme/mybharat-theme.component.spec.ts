import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { readFileSync } from 'fs';
import { EventService } from '../../services/event.service';
import { InitService } from '../../services/init.service';
import { AppTelemetryService } from '../../services/telemetry.service';
import { TenantService } from '../../services/tenant.service';
import { MybharatThemeComponent } from './mybharat-theme.component';

describe('MybharatThemeComponent', () => {
  let fixture: ComponentFixture<MybharatThemeComponent>;
  let initService: {
    configDetails: any;
    appConfig: { portalURL: string; externalPortalURL: string; telmetryUrl: string };
  };
  let telemetryService: { raiseImpression: jest.Mock };
  let http: { post: jest.Mock };
  let router: { url: string; navigateByUrl: jest.Mock };

  const tenant = (statisticsStyle: Record<string, any> = {}) => ({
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
      ...statisticsStyle,
    },
    contact: { phone: '', email: '', address: '' },
  });

  beforeEach(async () => {
    initService = {
      configDetails: tenant(),
      appConfig: {
        portalURL: 'https://example.com',
        externalPortalURL: 'https://mybharat.gov.in',
        telmetryUrl: 'https://example.com',
      },
    };
    telemetryService = { raiseImpression: jest.fn() };
    http = { post: jest.fn() };
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    router = { url: '/', navigateByUrl: jest.fn().mockResolvedValue(true) };

    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule],
      declarations: [MybharatThemeComponent],
      providers: [
        { provide: InitService, useValue: initService },
        {
          provide: TenantService,
          useValue: {
            applyTheme: jest.fn(),
            updateTitle: jest.fn(),
            updateFavicon: jest.fn(),
          },
        },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: jest.fn() } } } },
        { provide: AppTelemetryService, useValue: telemetryService },
        { provide: HttpClient, useValue: http },
        { provide: EventService, useValue: { dispatchChatbotEvent: jest.fn() } },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
  });

  const render = (statisticsStyle: Record<string, any> = {}): HTMLElement => {
    initService.configDetails = tenant(statisticsStyle);
    fixture = TestBed.createComponent(MybharatThemeComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  afterEach(() => {
    if (fixture) {
      fixture.destroy();
    }
    jest.restoreAllMocks();
  });

  it('applies normalized logo dimensions from branding', () => {
    const config = tenant();
    Object.assign(config.branding, { height: '50px;;;', width: '200px;' });
    initService.configDetails = config;
    fixture = TestBed.createComponent(MybharatThemeComponent);
    fixture.detectChanges();

    const logo = fixture.nativeElement.querySelector('.default-theme-logo') as HTMLElement;
    expect(logo.style.height).toBe('50px');
    expect(logo.style.width).toBe('200px');
  });

  it('removes long trailing CSS terminators without regex backtracking', () => {
    expect((MybharatThemeComponent as any).stripCssTerminators(`50px${';'.repeat(10_000)}`)).toBe('50px');
    expect((MybharatThemeComponent as any).stripCssTerminators('  75%;;;  ')).toBe('75%');
    expect((MybharatThemeComponent as any).stripCssTerminators('')).toBe('');
  });

  it('falls back independently for missing or invalid logo dimensions', () => {
    const config = tenant();
    Object.assign(config.branding, { height: 'invalid', width: '200px' });
    initService.configDetails = config;
    fixture = TestBed.createComponent(MybharatThemeComponent);
    fixture.detectChanges();

    const logo = fixture.nativeElement.querySelector('.default-theme-logo') as HTMLElement;
    expect(logo.style.height).toBe('');
    expect(logo.classList).toContain('h-12');
    expect(logo.style.width).toBe('200px');
    expect(logo.classList).toContain('w-auto');
  });

  it('applies branding header dimensions without requiring API navigation', () => {
    const config = tenant();
    Object.assign(config.branding, {
      headerWidth: '80%;', headerPaddingHorizontal: '32px;', headerPaddingVertical: '12px;',
    });
    initService.configDetails = config;
    fixture = TestBed.createComponent(MybharatThemeComponent);
    fixture.detectChanges();

    const header = fixture.nativeElement.querySelector('.default-theme-header') as HTMLElement;
    expect(header.style.width).toBe('80%');
    expect(header.style.paddingLeft).toBe('32px');
    expect(header.style.paddingRight).toBe('32px');
    expect(header.style.paddingTop).toBe('12px');
    expect(header.style.paddingBottom).toBe('12px');
    expect(header.classList).toContain('has-header-width');
    expect(header.classList).toContain('has-branding-header-padding-y');
    expect(header.classList).not.toContain('header-navbar');
  });

  it('preserves the existing balanced header when branding.headerWidth is missing or invalid', () => {
    let element = render();
    let header = element.querySelector('.default-theme-header') as HTMLElement;
    expect(header.style.width).toBe('');
    expect(header.style.paddingLeft).toBe('');
    expect(header.style.paddingTop).toBe('');
    expect(header.classList).not.toContain('has-header-width');
    expect(header.classList).not.toContain('has-branding-header-padding-y');
    expect(header.classList).toContain('container-balanced');

    const config = tenant();
    Object.assign(config.branding, {
      headerWidth: 'not-a-width', headerPaddingHorizontal: 'bad', headerPaddingVertical: 'bad',
    });
    initService.configDetails = config;
    fixture = TestBed.createComponent(MybharatThemeComponent);
    fixture.detectChanges();
    header = fixture.nativeElement.querySelector('.default-theme-header') as HTMLElement;
    expect(header.style.width).toBe('');
    expect(header.style.paddingLeft).toBe('');
    expect(header.style.paddingTop).toBe('');
    expect(header.classList).not.toContain('has-header-width');
    expect(header.classList).not.toContain('has-branding-header-padding-y');
  });

  describe('theme integration', () => {
    const sections: Array<[string, Record<string, any>, string]> = [
      ['header', {
        'header-navbar': { active: true },
        navigation: { active: true, items: [{ label: 'Home', type: 'scroll', sectionId: 'hero' }] },
      }, '.header-navbar'],
      ['hero', { 'custom-hero-section': { active: true } }, '.hero-section'],
      ['volunteer information', { 'volunteer-information': { enabled: true } }, '#volunteer-information'],
      ['course strips', {
        content: {
          ...tenant().content,
          showcasedCourses: {
            active: true,
            strips: [{ active: true, key: 'courses', sectionId: 'courses', title: 'Courses' }],
          },
        },
      }, '.showcased-course-strip'],
      ['footer', { 'footer-section': { enabled: true } }, '#footer-strip'],
    ];

    const renderConfig = (config: any): HTMLElement => {
      initService.configDetails = config;
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it.each(sections)('renders the %s independently of the other sections', (_name, config, selector) => {
      const element = renderConfig({ ...tenant(), ...config });
      const rendered = sections.map(section => section[2]).filter(item => element.querySelector(item));

      expect(rendered).toEqual([selector]);
      expect(element.querySelectorAll('.default-theme-header')).toHaveLength(1);
      expect(element.querySelectorAll('#hero')).toHaveLength(selector === '.hero-section' ? 1 : 0);
    });

    it('falls back to the default sections without any API section configuration', () => {
      const element = render();
      sections.forEach(([, , selector]) => expect(element.querySelector(selector)).toBeNull());
      expect(element.querySelector('#hero')).toBeNull();
    });

    it('handles a missing tenant configuration', () => {
      const element = renderConfig(null);
      expect(element.textContent).toContain('Tenant Configuration Not Found');
      expect(element.querySelector('header')).toBeNull();
    });

    it('reuses the loaded configuration and raises a single impression', () => {
      render();
      expect(http.post).not.toHaveBeenCalled();
      expect(telemetryService.raiseImpression).toHaveBeenCalledTimes(1);
    });

    it('renders the chatbot only when the configuration enables it', () => {
      expect(render().querySelector('app-chatbot')).toBeNull();
      fixture.destroy();
      expect(renderConfig({ ...tenant(), jagochatbot: { enabled: true } }).querySelector('app-chatbot')).not.toBeNull();
    });

    it('loads the shared default theme styles before its own', () => {
      const source = readFileSync(`${__dirname}/mybharat-theme.component.ts`, 'utf8');
      expect(source).toMatch(/styleUrls: \['\.\.\/default-theme\/default-theme\.component\.scss', '\.\/mybharat-theme/);
    });
  });

  describe('configuration-driven header navigation', () => {
    const headerNavbarConfig = () => ({
      active: true,
      height: '80px',
      backgroundColor: '#ffffff',
      paddingHorizontal: '24px',
      navigationButtonSpacing: '18px',
      dropdownWidth: '260px',
      dropdownBorderRadius: '0 0 10px 10px',
    });
    const navigationConfig = () => ([
      { label: 'Home', icon: 'home', active: true, type: 'scroll', sectionId: 'hero' },
      {
        label: 'Learning Courses', active: true, type: 'dropdown', children: [
          { label: 'Sports Volunteerism', active: true, type: 'scroll', sectionId: 'showcasedCourses' },
          { label: 'Hidden course', active: false, type: 'external', url: 'https://example.com/hidden' },
          { label: 'My Bharat Volunteers', active: true, type: 'external', url: 'https://mybharat.gov.in' },
        ],
      },
      {
        label: 'Login', active: true, type: 'login', style: {
          textColor: '#9a3412', borderColor: '#c2410c', borderWidth: '1px', borderRadius: '8px',
        },
      },
    ]);

    const renderHeader = (overrides: Record<string, any> = {}): HTMLElement => {
      const config = tenant();
      (config.content as any).loginButton = { text: 'Login', link: 'yuva_register' };
      Object.assign(config, {
        'header-navbar': headerNavbarConfig(),
        navigation: { active: true, items: navigationConfig() },
      }, overrides);
      initService.configDetails = config;
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it('resolves the API externalPortalURL and keeps portalURL as a compatibility fallback', () => {
      const resolveAppConfig = (InitService as any).resolveAppConfig;

      expect(resolveAppConfig({
        appConfig: {
          portalURL: 'https://mybharat-portal.uat.karmayogibharat.net',
          externalPortalURL: 'https://mybharat.gov.in',
        },
      }).externalPortalURL).toBe('https://mybharat.gov.in');

      expect(resolveAppConfig({
        appConfig: { portalURL: 'https://legacy.example.com' },
      }).externalPortalURL).toBe('https://legacy.example.com');
    });

    it('renders enabled parent items in the header', () => {
      const config = tenant();
      (config.content as any).loginButton = { text: 'Login', link: 'yuva_register' };
      (config as any).navigation = [{ label: 'Legacy hero item', type: 'scroll', sectionId: 'hero' }];
      Object.assign(config, {
        'custom-header-navbar': headerNavbarConfig(),
        'custom-navigation': navigationConfig(),
      });
      initService.configDetails = config;
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;

      expect(element.querySelector('.nav-menu')).not.toBeNull();
      expect(element.querySelectorAll(
        '.nav-menu > .nav-item, .nav-menu > .nav-dropdown-wrap'
      )).toHaveLength(3);
      // The legacy navigation lived inside the legacy hero, which this theme no longer renders.
      expect(element.querySelector('.default-theme-nav')).toBeNull();
    });

    it('provides a hamburger toggle and API-configured logo for the responsive drawer', () => {
      const element = renderHeader();
      const toggle = element.querySelector('.nav-menu-toggle') as HTMLButtonElement;
      const navigation = element.querySelector('#header-navigation') as HTMLElement;
      const drawerLogo = element.querySelector('.nav-drawer-logo') as HTMLImageElement;

      expect(toggle).not.toBeNull();
      expect(drawerLogo.getAttribute('src')).toBe('/logo.svg');
      expect(drawerLogo.alt).toBe('Test tenant Logo');
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      expect(toggle.textContent).toContain('menu');
      expect(navigation.classList).not.toContain('is-mobile-open');

      toggle.click();
      fixture.detectChanges();
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
      expect(toggle.textContent).toContain('close');
      expect(navigation.classList).toContain('is-mobile-open');

      const stylesheet = readFileSync(`${__dirname}/mybharat-theme.component.scss`, 'utf8');
      expect(stylesheet).toMatch(/@media \(max-width: 768px\)[\s\S]*?\.nav-menu-toggle\s*{[\s\S]*?display:\s*inline-flex;/);
      expect(stylesheet).toMatch(/\.nav-menu\s*{[\s\S]*?position:\s*fixed;[\s\S]*?transform:\s*translateX\(-100%\);[\s\S]*?&\.is-mobile-open\s*{[\s\S]*?transform:\s*translateX\(0\);/);
    });

    it('closes the mobile menu after selecting a navigation destination', () => {
      const element = renderHeader();
      const toggle = element.querySelector('.nav-menu-toggle') as HTMLButtonElement;
      toggle.click();
      fixture.detectChanges();

      (element.querySelector('.nav-menu > a') as HTMLElement).click();
      fixture.detectChanges();

      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      expect(element.querySelector('.nav-menu')?.classList).not.toContain('is-mobile-open');
    });

    it('closes the drawer from the backdrop and when resizing to desktop', () => {
      const element = renderHeader();
      const toggle = element.querySelector('.nav-menu-toggle') as HTMLButtonElement;
      const backdrop = element.querySelector('.nav-backdrop') as HTMLButtonElement;

      toggle.click();
      fixture.detectChanges();
      expect(backdrop.classList).toContain('is-visible');
      backdrop.click();
      fixture.detectChanges();
      expect(toggle.getAttribute('aria-expanded')).toBe('false');

      toggle.click();
      fixture.detectChanges();
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
      window.dispatchEvent(new Event('resize'));
      fixture.detectChanges();
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
    });

    it('uses the existing header when the legacy configuration is absent, disabled, or empty', () => {
      const renderLegacy = (navbar: any, items: any): HTMLElement => {
        const config = tenant();
        Object.assign(config, { 'custom-header-navbar': navbar, 'custom-navigation': items });
        initService.configDetails = config;
        fixture = TestBed.createComponent(MybharatThemeComponent);
        fixture.detectChanges();
        return fixture.nativeElement as HTMLElement;
      };
      let element = render();
      expect(element.querySelector('.nav-menu')).toBeNull();
      expect(element.querySelector('.default-theme-logo-wrapper')).not.toBeNull();

      element = renderLegacy({ active: false }, navigationConfig());
      expect(element.querySelector('.nav-menu')).toBeNull();
      expect(element.querySelector('.default-theme-logo-wrapper')).not.toBeNull();

      element = renderLegacy(headerNavbarConfig(), []);
      expect(element.querySelector('.nav-menu')).toBeNull();

      const config = tenant();
      Object.assign(config, {
        'custom-header-navbar': headerNavbarConfig(),
        'custom-navigation': [{ label: 'Login', active: true, type: 'login' }],
      });
      initService.configDetails = config;
      initService.appConfig.portalURL = '';
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).querySelector('.nav-menu')).toBeNull();
    });

    it('renders active dropdown children and closes after selection', () => {
      const element = renderHeader();
      const trigger = element.querySelector('.nav-dropdown-trigger') as HTMLButtonElement;
      trigger.click();
      fixture.detectChanges();

      const children = element.querySelectorAll('.nav-child');
      expect(children).toHaveLength(2);
      expect(element.textContent).not.toContain('Hidden course');
      (children[0] as HTMLElement).click();
      fixture.detectChanges();
      expect(element.querySelector('.nav-dropdown')).toBeNull();
    });

    it('scrolls to configured sections and ignores missing sections gracefully', () => {
      const element = renderHeader({ 'hero-section': { active: true } });
      const hero = element.querySelector('#hero') as HTMLElement;
      hero.scrollIntoView = jest.fn();
      (element.querySelector('.nav-menu > a') as HTMLElement).click();
      expect(hero.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });

      const component = fixture.componentInstance;
      expect(() => component.onNavigationClick(
        { ...component.navigationItems[0], sectionId: 'missing-section' },
        new MouseEvent('click')
      )).not.toThrow();
    });

    it('uses Angular routing for internal items and safe links for external and login items', () => {
      const navigation = navigationConfig();
      navigation.splice(1, 0, { label: 'About', active: true, type: 'internal', url: '/about' } as any);
      const element = renderHeader({ navigation: { items: navigation } });
      const links = Array.from(element.querySelectorAll('.nav-menu > a')) as HTMLAnchorElement[];
      links.find(link => link.textContent?.includes('About'))!.click();
      expect(router.navigateByUrl).toHaveBeenCalledWith('/about');
      expect(links.find(link => link.textContent?.includes('Login'))!.href)
        .toBe('https://mybharat.gov.in/yuva_register');

      (element.querySelector('.nav-dropdown-trigger') as HTMLElement).click();
      fixture.detectChanges();
      const external = Array.from(element.querySelectorAll('.nav-child'))
        .find(link => link.textContent?.includes('My Bharat Volunteers')) as HTMLAnchorElement;
      expect(external.href).toBe('https://mybharat.gov.in/');
      expect(external.target).toBe('_blank');
    });

    it('normalizes slashes when composing the API-driven login URL', () => {
      initService.appConfig.externalPortalURL = 'https://mybharat.gov.in/';
      const config = tenant();
      (config.content as any).loginButton = { text: 'Login', link: '/yuva_register' };
      Object.assign(config, {
        'custom-header-navbar': headerNavbarConfig(),
        'custom-navigation': navigationConfig(),
      });
      initService.configDetails = config;
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();

      const links = Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll('.nav-menu > a')
      ) as HTMLAnchorElement[];
      expect(links.find(link => link.textContent?.includes('Login'))!.href)
        .toBe('https://mybharat.gov.in/yuva_register');
    });

    it('takes the login link from the Login item url, then content.loginButton, then appConfig.portalURL', () => {
      const config = tenant();
      delete (config.content as any).loginButton;
      Object.assign(config, {
        'header-navbar': headerNavbarConfig(),
        navigation: { items: [{ label: 'Login', active: true, type: 'login', url: '/yuva_register' }] },
      });
      initService.configDetails = config;
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      let login = (fixture.nativeElement as HTMLElement).querySelector('.nav-menu > a') as HTMLAnchorElement;
      expect(login.href).toBe('https://mybharat.gov.in/yuva_register');
      fixture.destroy();

      (config.content as any).loginButton = { text: 'Login', link: 'old_register' };
      (config as any).navigation = { items: [{ label: 'Login', active: true, type: 'login', url: 'yuva_register' }] };
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      login = (fixture.nativeElement as HTMLElement).querySelector('.nav-menu > a') as HTMLAnchorElement;
      expect(login.href).toBe('https://mybharat.gov.in/yuva_register');
      fixture.destroy();

      (config as any).navigation = { items: [{ label: 'Login', active: true, type: 'login' }] };
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      login = (fixture.nativeElement as HTMLElement).querySelector('.nav-menu > a') as HTMLAnchorElement;
      expect(login.href).toBe('https://mybharat.gov.in/old_register');
      fixture.destroy();

      // The UAT MyBharat payload: an active Login item with neither url nor loginButton.
      delete (config.content as any).loginButton;
      initService.appConfig.portalURL = 'https://yuva-beta.mybharats.in/yuva_register';
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      login = (fixture.nativeElement as HTMLElement).querySelector('.nav-menu > a') as HTMLAnchorElement;
      expect(login.textContent?.trim()).toBe('Login');
      expect(login.href).toBe('https://yuva-beta.mybharats.in/yuva_register');
      fixture.destroy();

      initService.appConfig.portalURL = '';
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      expect(fixture.componentInstance.navigationItems).toHaveLength(0);
      fixture.destroy();

      initService.appConfig.portalURL = 'javascript:alert(1)';
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      expect(fixture.componentInstance.navigationItems).toHaveLength(0);
    });

    it('applies valid API styles and falls back when values are invalid', () => {
      const navigation = navigationConfig();
      navigation[0].style = { color: 'ignored', textColor: '#123456', fontSize: '19px', width: 'invalid' } as any;
      const element = renderHeader({ navigation: { items: navigation } });
      const header = element.querySelector('.header-navbar') as HTMLElement;
      const home = element.querySelector('.nav-menu > a') as HTMLElement;

      expect(header.style.getPropertyValue('--nav-height')).toBe('80px');
      expect(header.style.getPropertyValue('--nav-padding-x')).toBe('24px');
      expect(home.style.color).toBe('rgb(18, 52, 86)');
      expect(home.style.fontSize).toBe('19px');
      expect(home.style.width).toBe('');
    });

    it('gives branding header padding priority over legacy custom-header-navbar padding', () => {
      const config = tenant();
      Object.assign(config.branding, {
        headerPaddingHorizontal: '40px',
        headerPaddingVertical: '14px',
      });
      Object.assign(config, {
        'custom-header-navbar': headerNavbarConfig(),
        'custom-navigation': navigationConfig(),
      });
      initService.configDetails = config;
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();

      const header = fixture.nativeElement.querySelector('.header-navbar') as HTMLElement;
      expect(header.style.paddingLeft).toBe('40px');
      expect(header.style.paddingTop).toBe('14px');
      expect(header.style.getPropertyValue('--nav-padding-x')).toBe('40px');
      expect(header.style.getPropertyValue('--nav-padding-y')).toBe('14px');
    });

    it('keeps icons sized and centered according to the navigation item font size', () => {
      const stylesheet = readFileSync(`${__dirname}/mybharat-theme.component.scss`, 'utf8');
      const iconRule = stylesheet.match(/\.nav-item\s*>\s*\.nav-item-icon\s*\{([\s\S]*?)\}/);

      expect(iconRule).not.toBeNull();
      expect(iconRule![1]).toMatch(/font-size:\s*inherit;/);
      expect(iconRule![1]).toMatch(/width:\s*1em;/);
      expect(iconRule![1]).toMatch(/height:\s*1em;/);
      expect(iconRule![1]).toMatch(/align-items:\s*center;/);
      expect(iconRule![1]).toMatch(/justify-content:\s*center;/);
    });

    it('filters invalid URLs and partially configured dropdowns', () => {
      const element = renderHeader({
        navigation: { items: [
          null,
          { label: 'Inactive', active: false, type: 'scroll', sectionId: 'hero' },
          { label: '  ', active: true, type: 'scroll', sectionId: 'hero' },
          { label: 'Unknown', active: true, type: 'unsupported' },
          { label: 'Missing section', active: true, type: 'scroll' },
          { label: 'Unsafe internal', active: true, type: 'internal', url: 'https://example.com' },
          { label: 'Unsafe', active: true, type: 'external', url: 'javascript:alert(1)' },
          { label: 'Empty menu', active: true, type: 'dropdown', children: [] },
          { label: 'Home', active: true, type: 'scroll', sectionId: 'hero' },
        ] as any },
      });
      expect(element.querySelectorAll('.nav-item')).toHaveLength(1);
      expect(element.textContent).not.toContain('Unsafe');
      expect(element.textContent).not.toContain('Unknown');
    });

    it('supports keyboard opening, Escape, and outside-click closing', () => {
      const element = renderHeader();
      const trigger = element.querySelector('.nav-dropdown-trigger') as HTMLButtonElement;
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      fixture.detectChanges();
      expect(trigger.getAttribute('aria-expanded')).toBe('true');

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fixture.detectChanges();
      expect(element.querySelector('.nav-dropdown')).toBeNull();

      trigger.click();
      fixture.detectChanges();
      document.body.click();
      fixture.detectChanges();
      expect(element.querySelector('.nav-dropdown')).toBeNull();
    });

    it('keeps navigation fallbacks safe for unsupported and incomplete API items', () => {
      renderHeader();
      const component = fixture.componentInstance;
      const preventDefault = jest.fn();

      expect(component.navigationHref({ type: 'external', url: 'https://example.com', children: [], styleMap: {} } as any))
        .toBe('https://example.com');
      expect(component.navigationHref({ type: 'internal', url: '/about', children: [], styleMap: {} } as any))
        .toBe('/about');
      expect(component.navigationHref({ type: 'scroll', sectionId: 'hero', children: [], styleMap: {} } as any))
        .toBe('#hero');
      expect(component.navigationHref({ type: 'dropdown', children: [], styleMap: {} } as any)).toBeNull();

      component.onNavigationKeydown(
        component.navigationItems[1],
        { key: 'Tab', preventDefault } as any
      );
      expect(preventDefault).not.toHaveBeenCalled();

      (component.tenant!.content as any).loginButton = {};
      initService.appConfig.portalURL = '';
      const login = component.navigationItems.find(item => item.type === 'login')!;
      expect(component.navigationHref(login)).toBeNull();
      component.onNavigationClick(login, { preventDefault } as any);
      expect(preventDefault).toHaveBeenCalled();
    });

    it('ignores the removed responsive object and keeps mobile values in the stylesheet', () => {
      const element = renderHeader({
        'header-navbar': { ...headerNavbarConfig(), responsive: { navigationAlignment: 'left', itemWidth: '100%', paddingHorizontal: '12px' } },
      });
      const navigation = element.querySelector('.nav-menu') as HTMLElement;
      const header = element.querySelector('.header-navbar') as HTMLElement;
      expect(navigation.getAttribute('style')).not.toContain('--nav-mobile');
      expect(header.getAttribute('style')).not.toContain('--nav-mobile');

      const stylesheet = readFileSync(`${__dirname}/mybharat-theme.component.scss`, 'utf8');
      expect(stylesheet).not.toContain('--nav-mobile');
      expect(stylesheet).toMatch(/@media \(max-width: 767\.98px\)\s*{\s*\.header-navbar\s*{[^}]*padding:\s*0\.75rem 1rem;/);

      const component = fixture.componentInstance;
      const dropdown = component.navigationItems.find(item => item.type === 'dropdown')!;
      const event = { preventDefault: jest.fn() } as any;
      component.onNavigationClick(dropdown, event);
      expect(component.openDropdown).toBe(dropdown);
      component.onNavigationClick(dropdown, event);
      expect(component.openDropdown).toBeNull();
      component.toggleMobileMenu();
      component.openDropdown = dropdown;
      component.toggleMobileMenu();
      expect(component.openDropdown).toBeNull();
    });

    it('preserves drawer and dropdown state for inside events and closes it for outside events', () => {
      const element = renderHeader();
      const component = fixture.componentInstance;
      const dropdown = component.navigationItems.find(item => item.type === 'dropdown')!;
      const inside = element.querySelector('.nav-dropdown-wrap') as HTMLElement;

      component.openDropdown = dropdown;
      component.mobileMenuOpen = true;
      component.closeDropdownOnOutsideClick({ target: inside } as any);
      expect(component.openDropdown).toBe(dropdown);
      expect(component.mobileMenuOpen).toBe(true);

      component.closeDropdownOnOutsideClick({ target: document.body } as any);
      expect(component.openDropdown).toBeNull();
      expect(component.mobileMenuOpen).toBe(false);

      component.mobileMenuOpen = true;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 600 });
      component.closeMobileMenuOnDesktop();
      expect(component.mobileMenuOpen).toBe(true);
      component.closeDropdownOnEscape();
      expect(component.mobileMenuOpen).toBe(false);

      const external = dropdown.children.find(item => item.type === 'external')!;
      const preventDefault = jest.fn();
      component.onNavigationClick(external, { preventDefault } as any);
      expect(preventDefault).not.toHaveBeenCalled();
    });
  });

  describe('configuration-driven hero', () => {
    const heroConfig = (overrides: Record<string, any> = {}) => ({
      active: true,
      styleData: {
        width: '100%', minHeight: '585px', padding: '40px', backgroundImage: '/hero.jpg',
        backgroundOverlay: { active: true, backgroundColor: '#123456', opacity: 0.25 },
      },
      content: {
        tagline: { active: true, text: 'Learn & Grow', style: { fontSize: '27px', textColor: '#ff9900' } },
        heading: { active: true, text: 'Discover\nPotential', style: { fontSize: '70px' } },
        subheading: { active: false, text: 'Hidden subheading' },
        description: { active: true, text: 'Configured description' },
      },
      sliderData: {
        active: true,
        styleData: { autoplay: false, width: '100%', customHeight: '388px', borderRadius: '28px' },
        indicators: { active: true, activeColor: '#3454a4', width: '90px' },
        sliders: [
          { active: true, alt: 'First', banners: { xs: '/one-xs.jpg', s: '/one-s.jpg', xl: '/one-xl.jpg', xxl: '/one-xxl.jpg' } },
          { active: true, alt: 'Second', banners: { xl: '/two.jpg' } },
          { active: false, alt: 'Inactive', banners: { xl: '/hidden.jpg' } },
        ],
      },
      marquee: {
        active: true,
        styleData: { width: '80%', separator: '•', animationDuration: 20, pauseOnHover: true },
        items: [{ active: true, text: 'Explore courses' }, { active: false, text: 'Hidden' }, { text: 'Build skills' }],
      },
      ...overrides,
    });

    const renderHero = (heroSection: any, contentOverrides: Record<string, any> = {},
      key: 'hero-section' | 'custom-hero-section' = 'hero-section'): HTMLElement => {
      const config = tenant();
      Object.assign(config.content, contentOverrides);
      (config as any)[key] = heroSection;
      initService.configDetails = config;
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it('renders only the hero when explicitly enabled and applies API styles', () => {
      const element = renderHero(heroConfig());
      const hero = element.querySelector('#hero') as HTMLElement;
      const overlay = element.querySelector('.hero-overlay') as HTMLElement;
      const tagline = element.querySelector('.hero-tagline') as HTMLElement;

      expect(element.querySelectorAll('#hero')).toHaveLength(1);
      expect(hero.classList).toContain('hero-section');
      expect(hero.classList).not.toContain('blue-gradient');
      expect(hero.style.getPropertyValue('--hero-effective-min-height')).toBe('585px');
      expect(hero.style.getPropertyValue('--hero-padding')).toBe('40px');
      expect(overlay.style.backgroundColor).toBe('rgb(18, 52, 86)');
      expect(overlay.style.opacity).toBe('0.25');
      expect(tagline.style.getPropertyValue('--hero-font-size')).toBe('27px');
      expect(tagline.style.getPropertyValue('--hero-color')).toBe('#ff9900');
      expect(element.textContent).not.toContain('Hidden subheading');
    });

    it('renders no hero at all, not even the legacy one, for missing, null, and disabled configurations', () => {
      let element = render();
      expect(element.querySelector('#hero')).toBeNull();

      element = renderHero(null);
      expect(element.querySelector('#hero')).toBeNull();

      element = renderHero({ active: false });
      expect(element.querySelector('#hero')).toBeNull();
      expect(element.querySelector('.blue-gradient')).toBeNull();
      expect(element.querySelector('.hero-marquee')).toBeNull();
      // The rest of the page still renders.
      expect(element.querySelector('.default-theme-header')).not.toBeNull();
    });

    it('leaves unconfigured values to the stylesheet and omits a disabled overlay', () => {
      const element = renderHero({
        active: true,
        styleData: { backgroundOverlay: { active: false } },
        content: { heading: { text: 'Only configured field' } },
      });
      const hero = element.querySelector('.hero-section') as HTMLElement;
      const heading = element.querySelector('.hero-heading') as HTMLElement;

      expect(hero.getAttribute('style')).toBeNull();
      expect(heading.textContent).toContain('Only configured field');
      expect(heading.getAttribute('style')).toBeNull();
      expect(element.querySelector('.hero-overlay')).toBeNull();
    });

    it('preserves intermediate hero-section font weights from the API', () => {
      const config = heroConfig();
      (config.content.heading.style as any).fontWeight = 550;
      const element = renderHero(config);

      expect((element.querySelector('.hero-heading') as HTMLElement)
        .style.getPropertyValue('--hero-font-weight')).toBe('550');
    });

    it('gives configured height priority over a larger minHeight without clipping content', () => {
      const config = heroConfig();
      Object.assign(config.styleData, {
        height: '400px',
        minHeight: '585px',
        responsive: {
          width: '100%', height: 'auto', minHeight: 'auto', padding: '24px 16px', layout: 'column',
        },
      });
      const element = renderHero(config);
      const hero = element.querySelector('.hero-section') as HTMLElement;

      expect(hero.style.getPropertyValue('--hero-effective-min-height')).toBe('400px');
      expect(hero.style.getPropertyValue('--hero-mobile-width')).toBe('100%');
      expect(hero.style.getPropertyValue('--hero-mobile-effective-min-height')).toBe('auto');

      const stylesheet = readFileSync(`${__dirname}/mybharat-theme.component.scss`, 'utf8');
      expect(stylesheet).toMatch(/\.hero-section\s*{[\s\S]*?height:\s*auto;[\s\S]*?min-height:\s*var\(--hero-effective-min-height, auto\);/);
      expect(stylesheet).toMatch(/@media \(max-width: 1023\.98px\)\s*{[\s\S]*?\.hero-section\s*{[\s\S]*?width:\s*var\(--hero-mobile-width, 100%\);/);
      expect(stylesheet).toMatch(/@media \(max-width: 770px\)\s*{[\s\S]*?\.hero-section\s*{[\s\S]*?width:\s*100%;[\s\S]*?max-width:\s*100%;/);
      expect(stylesheet).toMatch(/@media \(max-width: 770px\)[\s\S]*?\.hero-layout\s*{[\s\S]*?flex-direction:\s*column;[\s\S]*?align-items:\s*center;/);
      expect(stylesheet).toMatch(/@media \(max-width: 770px\)[\s\S]*?\.hero-content,[\s\S]*?\.hero-carousel-column\s*{[\s\S]*?flex:\s*0 0 100%;[\s\S]*?width:\s*100%;/);
    });

    it('selects responsive sources, fills missing banner sizes, and navigates with indicators', () => {
      const element = renderHero(heroConfig());
      const pictures = element.querySelectorAll('.hero-slide');
      const secondSources = pictures[1].querySelectorAll('source');
      const indicators = element.querySelectorAll('.hero-indicator');

      expect(pictures).toHaveLength(2);
      expect(pictures[0].querySelector('img')?.getAttribute('src')).toBe('/one-xs.jpg');
      expect(secondSources[0].getAttribute('srcset')).toBe('/two.jpg');
      expect(secondSources[1].getAttribute('srcset')).toBe('/two.jpg');
      expect(pictures[1].querySelector('img')?.getAttribute('src')).toBe('/two.jpg');
      expect(indicators).toHaveLength(2);

      (indicators[1] as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(pictures[1].classList).toContain('is-active');
    });

    it('centers configured hero and marquee widths and keeps indicators aligned to the slider width', () => {
      const config = heroConfig();
      config.styleData.width = '80%';
      config.sliderData.styleData.width = '70%';
      const element = renderHero(config);
      const hero = element.querySelector('.hero-section') as HTMLElement;
      const carousel = element.querySelector('.hero-carousel') as HTMLElement;
      const indicators = element.querySelector('.hero-indicators') as HTMLElement;
      const marquee = element.querySelector('.hero-marquee') as HTMLElement;

      expect(hero.style.getPropertyValue('--hero-width')).toBe('80%');
      expect(carousel.style.getPropertyValue('--hero-carousel-image-width')).toBe('70%');
      expect(indicators.style.getPropertyValue('--hero-indicators-width')).toBe('70%');
      expect(marquee.style.getPropertyValue('--hero-marquee-width')).toBe('80%');

      const stylesheet = readFileSync(`${__dirname}/mybharat-theme.component.scss`, 'utf8');
      expect(stylesheet).toMatch(/\.hero-section\s*{[\s\S]*?margin-right:\s*auto;[\s\S]*?margin-left:\s*auto;/);
      expect(stylesheet).toMatch(/\.hero-section\.has-registration-card\s*{[\s\S]*?\.hero-layout\s*{[\s\S]*?max-width:\s*100%;/);
      expect(stylesheet).toMatch(/\.hero-carousel-column\s*{[\s\S]*?align-items:\s*center;/);
      expect(stylesheet).toMatch(/\.hero-marquee\s*{[\s\S]*?margin-right:\s*auto;[\s\S]*?margin-left:\s*auto;/);
    });

    it('handles empty and single-slide carousels without redundant indicators', () => {
      let config = heroConfig();
      config.sliderData.sliders = [];
      let element = renderHero(config);
      expect(element.querySelector('.hero-carousel-column')).toBeNull();

      config = heroConfig();
      config.sliderData.sliders = [config.sliderData.sliders[0]];
      element = renderHero(config);
      expect(element.querySelectorAll('.hero-slide')).toHaveLength(1);
      expect(element.querySelector('.hero-indicators')).toBeNull();
    });

    it('renders active marquee items and exposes a pause control', () => {
      const element = renderHero(heroConfig());
      expect(element.querySelectorAll('.hero-marquee-group')[0].textContent).toContain('Explore courses');
      expect(element.querySelectorAll('.hero-marquee-group')[0].textContent).toContain('Build skills');
      expect(element.textContent).not.toContain('Hidden');

      const toggle = element.querySelector('.hero-marquee-toggle') as HTMLButtonElement;
      toggle.click();
      fixture.detectChanges();
      expect(toggle.getAttribute('aria-pressed')).toBe('true');
      expect(element.querySelector('.hero-marquee-track')?.classList).toContain('is-paused');
    });

    it('keeps the pause control visually hidden', () => {
      const element = renderHero(heroConfig());
      expect(element.querySelector('.hero-marquee-toggle')).not.toBeNull();

      const stylesheet = readFileSync(`${__dirname}/mybharat-theme.component.scss`, 'utf8');
      expect(stylesheet).toMatch(/\.hero-marquee-toggle\s*{[\s\S]*?width:\s*1px;[\s\S]*?clip-path:\s*inset\(50%\);/);
      expect(stylesheet).not.toContain('hero-following-section');
    });

    it('advances autoplay and clears its timer during destruction', () => {
      jest.useFakeTimers();
      const config = heroConfig();
      config.sliderData.styleData = { autoplay: true, autoplayInterval: 1000 } as any;
      renderHero(config);

      expect(fixture.componentInstance.heroSlideIndex).toBe(0);
      jest.advanceTimersByTime(1000);
      expect(fixture.componentInstance.heroSlideIndex).toBe(1);
      fixture.destroy();
      expect(jest.getTimerCount()).toBe(0);
      jest.useRealTimers();
    });

    it('validates hero API values and ignores unsafe fallbacks', () => {
      renderHero(heroConfig());
      const component = fixture.componentInstance as any;

      expect(component.keywordOr('COVER', ['cover', 'contain'], 'contain')).toBe('cover');
      expect(component.keywordOr('invalid', ['cover', 'contain'], 'contain')).toBe('contain');
      expect(component.validNumber('', 1, 10, 5)).toBe(5);
      expect(component.validNumber('7', 1, 10, 5)).toBe(7);
      expect(component.validNumber(20, 1, 10, 5)).toBe(5);
      expect((MybharatThemeComponent as any).safeImageUrl('javascript:alert(1)')).toBe('');
      expect((MybharatThemeComponent as any).firstSafeImage(['javascript:bad', null])).toBe('');
      expect((MybharatThemeComponent as any).validGradient('linear-gradient(red, blue)'))
        .toBe('linear-gradient(red, blue)');
      expect((MybharatThemeComponent as any).validGradient('url(javascript:bad)')).toBe('');
      expect((MybharatThemeComponent as any).resolveAlignment('unknown', 'center')).toBe('center');
      expect((MybharatThemeComponent as any).cleanSectionId('#courses')).toBe('courses');
      expect((MybharatThemeComponent as any).isSafeInternalUrl('/about')).toBe(true);
      expect((MybharatThemeComponent as any).isSafeInternalUrl('https://example.com')).toBe(false);
      expect((MybharatThemeComponent as any).isSafeExternalUrl('https://example.com')).toBe(true);
      expect((MybharatThemeComponent as any).isSafeExternalUrl('mailto:test@example.com')).toBe(false);
      expect((MybharatThemeComponent as any).isSafeExternalUrl('not a URL')).toBe(false);

      const activeIndex = component.heroSlideIndex;
      component.selectHeroSlide(-1);
      component.selectHeroSlide(component.heroSlides.length);
      expect(component.heroSlideIndex).toBe(activeIndex);
    });

    it('sanitizes optional hero, slide, accent and marquee API branches', () => {
      const element = renderHero({
        active: true,
        styleData: {
          height: 'invalid', minHeight: '620px', backgroundImage: 'javascript:alert(1)',
          backgroundSize: 'invalid', backgroundRepeat: 'invalid',
          responsive: { layout: 'row', width: '95%', carouselWidth: '80%' },
          backgroundOverlay: { backgroundColor: '#112233', opacity: 2 },
        },
        content: {
          tagline: { text: null, style: { fontFamily: 'Arial' }, responsive: { textAlign: 'center' } },
          topAccent: { active: true, width: '40px', height: '4px', backgroundColor: '#abcdef', margin: '1px' },
          bottomAccent: { active: false },
        },
        sliderData: {
          active: true,
          styleData: {
            objectFit: 'contain', transitionDuration: 0, autoplay: false,
            responsive: { width: '80%', customHeight: '220px' },
          },
          indicators: { active: false, inactiveColor: '#eeeeee', responsive: { gap: '4px' } },
          sliders: [
            null,
            { active: true, banners: { xl: 'javascript:bad' } },
            { active: true, banners: { s: '/safe.jpg' } },
          ],
        },
        marquee: {
          active: true,
          styleData: {
            direction: 'right', textTransform: 'lowercase', backgroundGradient: 'linear-gradient(red, blue)',
            animationDuration: 5, responsive: { itemSpacing: '5px' },
          },
          items: [null, { active: true, text: '' }, { active: true, text: 'Safe item' }],
        },
      } as any);
      const component = fixture.componentInstance;

      expect((element.querySelector('.hero-section') as HTMLElement).style.backgroundImage).toBe('');
      expect(component.heroSlides).toHaveLength(1);
      expect(component.heroIndicatorsVisible).toBe(false);
      expect(component.heroAccentVisible).toEqual({ top: true, bottom: false });
      expect(component.heroAccentStyles.top.width).toBe('40px');
      expect(component.heroMarqueeItems).toEqual(['Safe item']);
      expect(component.heroMarqueeStyle['--hero-marquee-direction']).toBe('reverse');
      expect(component.heroMarqueeStyle['background-image']).toBe('linear-gradient(red, blue)');
      expect(component.heroMarqueeStyle['background-color']).toBe('');
    });

    it('keeps optional hero collections disabled when their API flags are false', () => {
      renderHero({
        active: true,
        styleData: {
          height: '420px', minHeight: '600px', backgroundImage: 'https://example.com/hero.jpg',
          responsive: { height: '300px', minHeight: '500px', layout: 'invalid' },
        },
        content: {
          tagline: { active: false, text: 'Hidden' },
          topAccent: { active: false },
        },
        sliderData: { active: false, sliders: [{ active: true, banners: { xl: '/hidden.jpg' } }] },
        marquee: { active: false, items: [{ active: true, text: 'Hidden item' }] },
      } as any);
      const component = fixture.componentInstance;

      expect(component.heroContent.tagline.active).toBe(false);
      expect(component.heroAccentVisible.top).toBe(false);
      expect(component.heroSlides).toEqual([]);
      expect(component.heroMarqueeItems).toEqual([]);
      expect(component.heroStyle['--hero-effective-min-height']).toBe('420px');
      expect(component.heroStyle['--hero-mobile-effective-min-height']).toBe('300px');
      expect(component.heroStyle['--hero-mobile-direction']).toBe('');
    });

    it('replaces the default gradient with a configured colour and composes both when a gradient is valid', () => {
      renderHero({
        active: true,
        marquee: {
          active: true,
          styleData: { backgroundColor: '#ee642f', backgroundGradient: 'not-a-gradient' },
          items: [{ text: 'Fallback' }],
        },
      } as any);
      expect(fixture.componentInstance.heroMarqueeStyle['background-color']).toBe('#ee642f');
      expect(fixture.componentInstance.heroMarqueeStyle['background-image']).toBe('none');

      fixture.destroy();
      renderHero({
        active: true,
        marquee: {
          active: true,
          styleData: {
            backgroundColor: '#ee642f',
            backgroundGradient: 'linear-gradient(90deg, #ee642f 0%, #ffd9c8 100%)',
          },
          items: [{ text: 'Gradient' }],
        },
      } as any);
      expect(fixture.componentInstance.heroMarqueeStyle['background-image'])
        .toBe('linear-gradient(90deg, #ee642f 0%, #ffd9c8 100%)');
    });

    it('renders the enhanced registration, shaped carousel, decorations and statistics from the API', () => {
      const config = heroConfig();
      Object.assign(config.styleData, { backgroundColor: '#ffffff' });
      Object.assign(config.content, {
        registrationCard: {
          active: true,
          icon: 'bar_chart',
          iconAlt: 'Registration',
          text: { text: '3 Crore+ Youth Registered', style: { fontSize: '18px' } },
          image: {
            url: '/registered-youth.png', alt: 'Registered youth', width: '180px', height: '52px', alignment: 'right',
          },
        },
      });
      Object.assign(config.sliderData.styleData, { shape: 'custom' });
      Object.assign(config.sliderData.indicators, {
        alignment: 'left', responsive: { alignment: 'right' },
      });
      Object.assign(config.sliderData, {
        decorativeImages: {
          upperLeft: '/upper-left.jpg', upperRight: 'javascript:bad', lowerRight: '/lower-right.jpg',
        },
      });
      (config as any).statistics = {
        active: true,
        backgroundColor: '#fff3e8',
        items: [
          {
            icon: 'groups', iconAlt: 'Youth',
            title: { text: '3 Crore+', style: { fontSize: '28px', textColor: '#111111', textAlignment: 'center', fontWeight: 800 } },
            description: { text: 'Youth on MY Bharat', style: { fontSize: '16px', textColor: '#17143d', textAlignment: 'left', fontWeight: 400 } },
          },
          { active: false, title: { text: 'Hidden statistic' } },
          { icon: 'javascript:bad', title: { text: '  ' }, description: { text: '' } },
        ],
      };

      const element = renderHero(config);
      const hero = element.querySelector('.hero-section') as HTMLElement;
      const image = element.querySelector('.hero-configurable-image') as HTMLImageElement;
      const statistic = element.querySelector('.hero-stat-card') as HTMLElement;
      const statisticTitle = statistic.querySelector('.hero-stat-title') as HTMLElement;

      expect(hero.style.backgroundColor).toBe('rgb(255, 255, 255)');
      expect(hero.classList).toContain('has-registration-card');
      expect(element.querySelector('.hero-registration-text')?.textContent).toContain('3 Crore+ Youth Registered');
      expect(image.getAttribute('src')).toBe('/registered-youth.png');
      expect(image.style.width).toBe('180px');
      expect(image.style.height).toBe('52px');
      expect(image.classList).toContain('align-right');
      expect(element.querySelectorAll('.hero-material-icon')).toHaveLength(2);
      expect(element.querySelector('.hero-carousel')?.classList).toContain('shape-custom');
      expect(element.querySelector('.hero-carousel-frame')?.classList).toContain('shape-custom-frame');
      expect(element.querySelector('.hero-carousel-column')?.classList).toContain('has-custom-shape');
      expect(fixture.componentInstance.heroIndicatorStyle['--hero-indicator-justify'])
        .toBe('flex-start');
      expect(fixture.componentInstance.heroIndicatorStyle['--hero-mobile-indicator-justify'])
        .toBe('flex-end');
      expect(element.querySelectorAll('.hero-decoration')).toHaveLength(2);
      expect(element.querySelectorAll('.hero-stat-card')).toHaveLength(1);
      expect(statisticTitle.style.getPropertyValue('--hero-stat-font-size')).toBe('28px');
      expect(statisticTitle.style.getPropertyValue('--hero-stat-align')).toBe('center');
      expect((element.querySelector('.hero-statistics') as HTMLElement)
        .style.getPropertyValue('--hero-stat-background')).toBe('#fff3e8');

      image.dispatchEvent(new Event('error'));
      expect(image.hidden).toBe(true);

      const stylesheet = readFileSync(`${__dirname}/mybharat-theme.component.scss`, 'utf8');
      expect(stylesheet).toMatch(/\.hero-carousel\.shape-custom\s*{[\s\S]*?height:\s*var\(--hero-carousel-height, 510px\);/);
      expect(stylesheet).toMatch(/\.hero-carousel-frame\.shape-custom-frame[\s\S]*?calc\(var\(--hero-carousel-height, 510px\) \* 0\.86\)/);
      expect(stylesheet).toMatch(/\.hero-carousel\.shape-custom\s*{[\s\S]*?clip-path:\s*inset\(0 round 49% 49% 50% 50% \/ 20% 20% 35% 35%\)/);
      expect(stylesheet).toMatch(/\.hero-carousel-column\.has-custom-shape\s*{[\s\S]*?\.hero-decoration\.upper-left[\s\S]*?left:\s*-46px;/);
      expect(stylesheet).toMatch(/\.hero-indicator\.is-active\s*{[\s\S]*?width:\s*var\(--hero-indicator-height, 8px\);/);
      expect(stylesheet).toMatch(/@media \(max-width: 639\.98px\)\s*{[\s\S]*?\.hero-carousel\.shape-custom\s*{[\s\S]*?100vw - 32px/);
      expect(stylesheet).toMatch(/\.hero-marquee\.is-enhanced-hero-marquee\s*{[\s\S]*?justify-content:\s*flex-start;/);
    });

    it('hides empty enhanced branches and safely falls back for invalid values', () => {
      const config = heroConfig();
      Object.assign(config.styleData, { backgroundColor: 'invalid' });
      Object.assign(config.content, {
        registrationCard: {
          active: true,
          icon: 'javascript:bad',
          text: { text: '' },
          image: { url: 'javascript:bad', width: 'invalid', height: 'invalid', alignment: 'sideways' },
        },
      });
      Object.assign(config.sliderData.styleData, { shape: 'triangle' });
      (config as any).statistics = { active: false, items: [{ title: { text: 'Hidden' } }] };

      const element = renderHero(config);
      const hero = element.querySelector('.hero-section') as HTMLElement;

      // An invalid colour is dropped, so the stylesheet's white background applies.
      expect(hero.style.backgroundColor).toBe('');
      expect(hero.classList).not.toContain('has-registration-card');
      expect(element.querySelector('.hero-registration-card')).toBeNull();
      expect(element.querySelector('.hero-carousel')?.classList).toContain('shape-custom');
      expect(element.querySelector('.hero-decoration')).toBeNull();
      expect(element.querySelector('.hero-statistics')).toBeNull();
    });

    it('renders dynamic youth images and badge instead of the legacy registration image', () => {
      const config = heroConfig();
      Object.assign(config.content, {
        registrationCard: {
          active: true,
          text: { text: '3 Crore+ Youth Registered' },
          image: { url: '/legacy-registration.png' },
          'youth-register-images': {
            images: ['/youth-1.jpg', { url: '/youth-2.jpg', alt: 'Youth two' }, 'javascript:bad'],
            badgeText: '3+',
          },
        },
      });

      const element = renderHero(config);
      const images = element.querySelectorAll('.hero-youth-image') as NodeListOf<HTMLImageElement>;

      expect(images).toHaveLength(2);
      expect(images[0].getAttribute('src')).toBe('/youth-1.jpg');
      expect(images[1].getAttribute('alt')).toBe('Youth two');
      expect(element.querySelector('.hero-youth-badge')?.textContent).toContain('3+');
      expect(element.querySelector('.hero-configurable-image')).toBeNull();
    });

    it('supports Form API icon-keyed youth images and uses text for the final badge', () => {
      const config = heroConfig();
      Object.assign(config.content, {
        registrationCard: {
          active: true,
          text: { text: '3 Crore+ Youth Registered' },
          image: { active: true, alt: 'Legacy registration image' },
          'youth-register-images': {
            text: '3+',
            images: {
              icon3: '/youth-3.jpg',
              icon1: '/youth-1.jpg',
              icon4: '/youth-4.jpg',
              icon2: '/youth-2.jpg',
            },
          },
        },
      });

      const element = renderHero(config);
      const images = element.querySelectorAll('.hero-youth-image') as NodeListOf<HTMLImageElement>;
      expect(images).toHaveLength(4);
      expect(Array.from(images).map(image => image.getAttribute('src')))
        .toEqual(['/youth-1.jpg', '/youth-2.jpg', '/youth-3.jpg', '/youth-4.jpg']);
      expect(element.querySelector('.hero-youth-badge')?.textContent?.trim()).toBe('3+');
      expect(element.querySelector('.hero-configurable-image')).toBeNull();
    });

    it('hides an empty youth badge and falls back to the legacy image for empty youth images', () => {
      const config = heroConfig();
      Object.assign(config.content, {
        registrationCard: {
          active: true,
          image: { url: '/legacy-registration.png' },
          'youth-register-images': { images: ['', 'javascript:bad'], badgeText: '' },
        },
      });

      const element = renderHero(config);
      expect(element.querySelector('.hero-youth-image')).toBeNull();
      expect(element.querySelector('.hero-youth-badge')).toBeNull();
      expect((element.querySelector('.hero-configurable-image') as HTMLImageElement).src)
        .toContain('/legacy-registration.png');
    });
  });

  describe('hero-section configuration', () => {
    const url = (name: string) => `https://portal.igotkarmayogi.gov.in/content-store/orgStore/1/${name}.png`;
    const render = (config: Record<string, any>): HTMLElement => {
      initService.configDetails = { ...tenant(), ...config } as any;
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };
    const textOf = (element: HTMLElement, selector: string) => element.querySelector(selector)?.textContent?.trim();
    const stylesheet = () => readFileSync(`${__dirname}/mybharat-theme.component.scss`, 'utf8');

    it('renders the hero from the hero-section key', () => {
      const element = render({ 'hero-section': { active: true, content: { heading: 'From hero-section' } } });
      expect(element.querySelector('.hero-section')).not.toBeNull();
      expect(textOf(element, '.hero-heading')).toBe('From hero-section');
    });

    it('still reads the former custom-hero-section key', () => {
      const element = render({ 'custom-hero-section': { active: true, content: { heading: 'From legacy key' } } });
      expect(textOf(element, '.hero-heading')).toBe('From legacy key');
    });

    it('prefers hero-section when both keys are present, even when it is disabled', () => {
      let element = render({
        'hero-section': { active: true, content: { heading: 'New' } },
        'custom-hero-section': { active: true, content: { heading: 'Old' } },
      });
      expect(textOf(element, '.hero-heading')).toBe('New');

      element = render({
        'hero-section': { active: false },
        'custom-hero-section': { active: true, content: { heading: 'Old' } },
      });
      expect(element.querySelector('.hero-section')).toBeNull();
      expect(element.querySelector('#hero')).toBeNull();
    });

    it('accepts plain strings for text blocks and emits no inline typography for them', () => {
      const element = render({
        'hero-section': {
          active: true,
          content: {
            tagline: 'Tagline', heading: 'Heading', description: 'Description', subheading: 'Subheading',
            registrationCard: { text: 'Registered' },
          },
        },
      });
      ['tagline', 'heading', 'summary', 'subheading', 'registration-text'].forEach(name => {
        const block = element.querySelector(`.hero-${name}`) as HTMLElement;
        expect(block.textContent?.trim()).toBeTruthy();
        expect(block.getAttribute('style')).toBeNull();
      });
    });

    it('emits only the configured text values, with mobile values under their own variables', () => {
      const element = render({
        'hero-section': {
          active: true,
          content: {
            heading: {
              text: 'Styled', style: { fontSize: '40px', textColor: '#123456', margin: 'invalid' },
              responsive: { fontSize: '30px', textColor: '#ffffff' },
            },
          },
        },
      });
      const heading = element.querySelector('.hero-heading') as HTMLElement;
      expect(fixture.componentInstance.heroContent.heading.style).toEqual({
        '--hero-font-size': '40px',
        '--hero-color': '#123456',
        '--hero-mobile-font-size': '30px',
      });
      expect(heading.style.getPropertyValue('--hero-margin')).toBe('');
    });

    it('applies common statistic styles with per-item overrides', () => {
      render({
        'hero-section': {
          active: true,
          statistics: {
            titleStyle: { fontSize: '30px', textAlignment: 'center' },
            descriptionStyle: { textColor: '#222222' },
            items: [
              { icon: url('a'), title: 'One', description: 'First' },
              { icon: url('b'), title: { text: 'Two', style: { fontSize: '20px' } },
                description: { text: 'Second', style: { fontSize: '16px' } } },
            ],
          },
        },
      });
      const [first, second] = fixture.componentInstance.heroStatistics;
      expect(first.title.text).toBe('One');
      expect(first.title.style['--hero-stat-font-size']).toBe('30px');
      expect(first.title.style['--hero-stat-align']).toBe('center');
      expect(first.description.style['--hero-stat-color']).toBe('#222222');
      expect(first.description.style['--hero-stat-font-size']).toBe('');
      expect(second.title.style['--hero-stat-font-size']).toBe('20px');
      expect(second.title.style['--hero-stat-align']).toBe('center');
      expect(second.description.style['--hero-stat-font-size']).toBe('16px');
      expect(second.description.style['--hero-stat-color']).toBe('#222222');
    });

    it('keeps the statistic defaults in the stylesheet', () => {
      expect(stylesheet()).toMatch(/\.hero-stat-title\s*{[^}]*--hero-stat-font-size:\s*26px;[^}]*--hero-stat-weight:\s*700;/);
      expect(stylesheet()).toMatch(/\.hero-stat-description\s*{[^}]*--hero-stat-font-size:\s*14px;[^}]*--hero-stat-color:\s*#17143d;/);
    });

    it('uses a single slide image for every breakpoint and lets breakpoint banners override it', () => {
      const element = render({
        'hero-section': {
          active: true,
          sliderData: {
            sliders: [
              { image: url('single'), alt: 'Single' },
              { image: url('base'), banners: { xs: url('small') } },
              { image: 'javascript:bad' },
            ],
          },
        },
      });
      const [single, mixed] = fixture.componentInstance.heroSlides;
      expect(fixture.componentInstance.heroSlides).toHaveLength(2);
      expect(single.banners).toEqual({ xs: url('single'), s: url('single'), xl: url('single'), xxl: url('single') });
      expect(mixed.banners).toEqual({ xs: url('small'), s: url('base'), xl: url('base'), xxl: url('base') });
      expect(element.querySelector('.hero-slide img')?.getAttribute('alt')).toBe('Single');
    });

    it('still reads breakpoint banners without an image', () => {
      render({ 'hero-section': { active: true, sliderData: { sliders: [{ banners: { s: url('s'), xl: url('xl') } }] } } });
      expect(fixture.componentInstance.heroSlides[0].banners)
        .toEqual({ xs: url('xl'), s: url('s'), xl: url('xl'), xxl: url('xl') });
    });

    it('renders a minimal configuration with stylesheet defaults and no optional parts', () => {
      const element = render({ 'hero-section': { active: true } });
      const component = fixture.componentInstance;

      expect(textOf(element, '.hero-tagline')).toBe('Learn & Grow');
      expect(element.querySelector('.hero-overlay')).toBeNull();
      expect(element.querySelector('.hero-accent')).toBeNull();
      expect(element.querySelector('.hero-registration-card')).toBeNull();
      expect(element.querySelector('.hero-carousel-column')).toBeNull();
      expect(element.querySelector('.hero-statistics')).toBeNull();
      expect(element.querySelector('.hero-marquee')).toBeNull();
      expect(Object.values(component.heroStyle).every(value => value === '')).toBe(true);
      expect(Object.values(component.heroCarouselStyle).every(value => value === '')).toBe(true);
      expect(Object.values(component.heroIndicatorStyle).every(value => value === '')).toBe(true);
      expect(Object.values(component.heroMarqueeStyle).every(value => value === '')).toBe(true);
    });

    it('shows accents and the overlay only when configured and active', () => {
      let element = render({
        'hero-section': {
          active: true,
          styleData: { backgroundOverlay: { opacity: 0.3 } },
          content: { topAccent: {}, bottomAccent: { active: false } },
        },
      });
      expect(element.querySelector('.hero-accent-top')).not.toBeNull();
      expect(element.querySelector('.hero-accent-bottom')).toBeNull();
      const overlay = element.querySelector('.hero-overlay') as HTMLElement;
      expect(overlay.style.opacity).toBe('0.3');
      expect(overlay.style.backgroundColor).toBe('');

      element = render({ 'hero-section': { active: true, styleData: { backgroundOverlay: { active: false } } } });
      expect(element.querySelector('.hero-overlay')).toBeNull();
    });

    it('honours visibility flags for text, statistics and marquee items', () => {
      const element = render({
        'hero-section': {
          active: true,
          content: { tagline: { active: false, text: 'Hidden tagline' }, heading: '' },
          statistics: { items: [{ active: false, title: 'Hidden stat' }, { title: 'Shown stat' }] },
          marquee: { items: ['First', { text: 'Hidden item', active: false }, '  ', { text: 'Second' }] },
        },
      });
      expect(element.querySelector('.hero-tagline')).toBeNull();
      expect(element.querySelector('.hero-heading')).toBeNull();
      expect(element.querySelectorAll('.hero-stat-card')).toHaveLength(1);
      expect(fixture.componentInstance.heroMarqueeItems).toEqual(['First', 'Second']);
    });

    it('sets marquee animation values only when they are valid', () => {
      render({
        'hero-section': {
          active: true,
          marquee: { styleData: { animationDuration: 0, separator: '|', direction: 'right' }, items: ['One'] },
        },
      });
      const style = fixture.componentInstance.heroMarqueeStyle;
      expect(style['--hero-marquee-duration']).toBe('');
      expect(style['--hero-marquee-separator']).toBe('"|"');
      expect(style['--hero-marquee-direction']).toBe('reverse');
    });

    it('applies tagline and heading typography and the heading gradient from the API', () => {
      const element = render({
        'hero-section': {
          active: true,
          content: {
            tagline: { text: 'Tagline', style: { fontFamily: 'Arial', textColor: '#010203', fontWeight: 500, fontSize: '18px' } },
            heading: {
              text: 'Heading',
              style: { fontFamily: 'Georgia', textColor: '#040506', fontWeight: 900, fontSize: '44px',
                backgroundGradient: 'linear-gradient(90deg, #000000 0%, #ffffff 100%)' },
            },
          },
        },
      });
      const tagline = element.querySelector('.hero-tagline') as HTMLElement;
      const heading = element.querySelector('.hero-heading') as HTMLElement;
      expect(tagline.style.getPropertyValue('--hero-font-family')).toBe('Arial');
      expect(tagline.style.getPropertyValue('--hero-color')).toBe('#010203');
      expect(tagline.style.getPropertyValue('--hero-font-weight')).toBe('500');
      expect(tagline.style.getPropertyValue('--hero-font-size')).toBe('18px');
      expect(heading.style.getPropertyValue('--hero-font-family')).toBe('Georgia');
      expect(heading.style.getPropertyValue('--hero-font-size')).toBe('44px');
      expect(heading.style.getPropertyValue('--hero-text-gradient'))
        .toBe('linear-gradient(90deg, #000000 0%, #ffffff 100%)');
    });

    it('ignores an unsafe heading gradient and keeps the stylesheet gradient as the default', () => {
      render({ 'hero-section': { active: true, content: { heading: { text: 'H', style: { backgroundGradient: 'url(javascript:x)' } } } } });
      expect(fixture.componentInstance.heroContent.heading.style['--hero-text-gradient']).toBeUndefined();
      expect(stylesheet()).toMatch(/background:\s*var\(--hero-text-gradient, linear-gradient\(104\.33deg, #dc622f 1\.14%, #ff922f 98\.06%\)\);/);
    });

    it('shares bodyStyle between the description and subheading, with per-block overrides', () => {
      render({
        'hero-section': {
          active: true,
          content: {
            bodyStyle: { fontSize: '17px', textColor: '#222222', fontWeight: 500 },
            description: 'Description',
            subheading: { text: 'Subheading', style: { fontSize: '21px' } },
            tagline: 'Tagline',
          },
        },
      });
      const { description, subheading, tagline } = fixture.componentInstance.heroContent;
      expect(description.style).toEqual({
        '--hero-font-size': '17px', '--hero-color': '#222222', '--hero-font-weight': '500',
      });
      expect(subheading.style).toEqual({
        '--hero-font-size': '21px', '--hero-color': '#222222', '--hero-font-weight': '500',
      });
      expect(tagline.style).toEqual({});
    });

    it('applies fontFamily and textAlign from the common statistic styles, keeping the textAlignment alias', () => {
      render({
        'hero-section': {
          active: true,
          statistics: {
            titleStyle: { fontFamily: 'Arial', textAlign: 'right' },
            descriptionStyle: { fontFamily: 'Georgia', textAlignment: 'center' },
            items: [{ title: 'One', description: 'First' }, { title: 'Two', description: 'Second' }],
          },
        },
      });
      fixture.componentInstance.heroStatistics.forEach(item => {
        expect(item.title.style['--hero-stat-font-family']).toBe('Arial');
        expect(item.title.style['--hero-stat-align']).toBe('right');
        expect(item.description.style['--hero-stat-font-family']).toBe('Georgia');
        expect(item.description.style['--hero-stat-align']).toBe('center');
      });
    });

    it('applies the marquee styles from the API and keeps the width within the viewport', () => {
      const element = render({
        'hero-section': {
          active: true,
          marquee: {
            styleData: {
              width: '80%', fontFamily: 'Arial', textColor: '#000000', fontWeight: 400, fontSize: '20px',
              letterSpacing: '1px', backgroundGradient: 'linear-gradient(90deg, #111111 0%, #222222 100%)',
            },
            items: ['One'],
          },
        },
      });
      const marquee = element.querySelector('.hero-marquee') as HTMLElement;
      expect(marquee.style.getPropertyValue('--hero-marquee-width')).toBe('80%');
      expect(marquee.style.fontFamily).toBe('Arial');
      expect(marquee.style.color).toBe('rgb(0, 0, 0)');
      expect(marquee.style.fontWeight).toBe('400');
      expect(marquee.style.getPropertyValue('--hero-marquee-font-size')).toBe('20px');
      expect(marquee.style.getPropertyValue('--hero-marquee-letter-spacing')).toBe('1px');
      expect(fixture.componentInstance.heroMarqueeStyle['background-image'])
        .toBe('linear-gradient(90deg, #111111 0%, #222222 100%)');
      expect(stylesheet()).toMatch(/\.hero-marquee\s*{[^}]*width:\s*var\(--hero-marquee-width, 95%\);[^}]*max-width:\s*100%;/);
    });

    it('pauses the marquee on hover only when pauseOnHover is not false', () => {
      let element = render({ 'hero-section': { active: true, marquee: { items: ['One'] } } });
      expect(element.querySelector('.hero-marquee')?.classList).toContain('pause-on-hover');

      element = render({ 'hero-section': { active: true, marquee: { styleData: { pauseOnHover: false }, items: ['One'] } } });
      expect(element.querySelector('.hero-marquee')?.classList).not.toContain('pause-on-hover');
      expect(element.querySelector('.hero-marquee-track')?.classList).not.toContain('is-paused');
    });

    it('ignores null and partial style objects', () => {
      const element = render({
        'hero-section': {
          active: true,
          content: { bodyStyle: null, heading: { text: 'H', style: null }, description: { text: 'D', style: { fontSize: null } } },
          statistics: { titleStyle: null, descriptionStyle: undefined, items: [{ title: { text: 'T', style: null } }] },
          marquee: { styleData: null, items: ['One'] },
        },
      });
      expect(element.querySelector('.hero-heading')?.getAttribute('style')).toBeNull();
      expect(element.querySelector('.hero-summary')?.getAttribute('style')).toBeNull();
      expect(Object.values(fixture.componentInstance.heroStatistics[0].title.style).every(v => v === '')).toBe(true);
      expect(element.querySelector('.hero-marquee')?.classList).toContain('pause-on-hover');
    });

    it('keeps the MyBharat defaults in the stylesheet', () => {
      const css = stylesheet();
      expect(css).toMatch(/\.hero-tagline\s*{[^}]*--hero-font-size:\s*16px;[^}]*--hero-color:\s*#f59a23;/);
      expect(css).toMatch(/\.hero-heading\s*{[^}]*--hero-font-size:\s*50px;[^}]*--hero-mobile-font-size:\s*36px;/);
      expect(css).toMatch(/\.hero-indicator\s*{[^}]*width:\s*var\(--hero-indicator-width, 38px\);/);
      expect(css).toMatch(/\.hero-marquee\s*{[^}]*background-image:\s*linear-gradient\(90deg, #ff512f 0%, #fa8b70 30%, #fa8b70 50%\);/);
      expect(css).toMatch(/--hero-mobile-carousel-image-width, 88%/);
    });
  });

  describe('header-navbar and navigation configuration', () => {
    const items = () => ([
      { label: 'Home', icon: 'home', active: true, type: 'scroll', sectionId: 'hero' },
      {
        label: 'Learning Courses', active: true, type: 'dropdown', children: [
          { label: 'Sports Volunteerism', active: true, type: 'scroll', sectionId: 'hero' },
          { label: 'Hidden child', active: false, type: 'scroll', sectionId: 'hero' },
          { label: 'MY Bharat Volunteers', active: true, type: 'scroll', sectionId: 'hero', newTab: true },
        ],
      },
      { label: 'Hidden item', active: false, type: 'scroll', sectionId: 'hero' },
      { label: 'Login', active: true, type: 'login' },
    ]);
    const buttonStyle = { backgroundColor: 'transparent', textColor: '#111111', fontSize: '18px', fontWeight: 400, padding: '8px 10px' };
    const loginStyle = {
      backgroundColor: '#ffffff', textColor: '#9A3412', fontSize: '14px', fontWeight: 400, borderColor: '#C2410C',
      borderWidth: '1px', borderRadius: '8px', width: '86px', height: '40px', padding: '8px 16px',
    };
    const renderHeader = (config: Record<string, any>): HTMLElement => {
      const base = tenant();
      (base.content as any).loginButton = { text: 'Login', link: 'yuva_register' };
      initService.configDetails = { ...base, ...config } as any;
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };
    const full = (header: Record<string, any> = {}, navigation: Record<string, any> = {}) => ({
      'header-navbar': { active: true, height: '100px', ...header },
      navigation: { active: true, buttonSpacing: '16px', buttonStyle, loginStyle, items: items(), ...navigation },
    });
    const buttons = (element: HTMLElement) =>
      Array.from(element.querySelectorAll('.nav-menu > .nav-item, .nav-dropdown-trigger')) as HTMLElement[];

    it('renders the header from the header-navbar and navigation keys', () => {
      const element = renderHeader(full());
      const header = element.querySelector('header') as HTMLElement;
      expect(header.classList).toContain('header-navbar');
      expect(header.style.getPropertyValue('--nav-height')).toBe('100px');
      expect((element.querySelector('.nav-menu') as HTMLElement).style.getPropertyValue('--nav-gap')).toBe('16px');
      expect(buttons(element).map(button => button.textContent?.trim())).toEqual(['homeHome', 'Learning Courseskeyboard_arrow_down', 'Login']);
    });

    it('prefers the new keys over the former ones', () => {
      const element = renderHeader({
        ...full({}, { items: [{ label: 'New', active: true, type: 'scroll', sectionId: 'hero' }] }),
        'custom-header-navbar': { active: true, height: '10px' },
        'custom-navigation': [{ label: 'Old', active: true, type: 'scroll', sectionId: 'hero' }],
      });
      expect(element.textContent).toContain('New');
      expect(element.textContent).not.toContain('Old');
      expect((element.querySelector('header') as HTMLElement).style.getPropertyValue('--nav-height')).toBe('100px');
    });

    it('still reads the former custom-header-navbar and custom-navigation keys', () => {
      const element = renderHeader({
        'custom-header-navbar': { active: true, height: '90px' },
        'custom-navigation': [{ label: 'Legacy', active: true, type: 'scroll', sectionId: 'hero', style: { fontSize: '17px' } }],
      });
      const item = element.querySelector('.nav-menu > a') as HTMLElement;
      expect(item.textContent).toContain('Legacy');
      expect(item.style.fontSize).toBe('17px');
      expect((element.querySelector('header') as HTMLElement).style.getPropertyValue('--nav-height')).toBe('90px');
    });

    it('ignores the array form of navigation used by the other themes', () => {
      const element = renderHeader({
        navigation: [{ label: 'Hero link', url: '#hero' }],
        'custom-header-navbar': { active: true },
        'custom-navigation': [{ label: 'Legacy', active: true, type: 'scroll', sectionId: 'hero' }],
      });
      expect(element.querySelector('.nav-menu')?.textContent).toContain('Legacy');
      expect(fixture.componentInstance.navItems.map(item => item.label)).toEqual(['Hero link']);
    });

    it('applies the common button style to every button and dropdown child, except Login', () => {
      const element = renderHeader(full());
      const [home, courses, login] = buttons(element);
      (courses as HTMLButtonElement).click();
      fixture.detectChanges();
      const children = Array.from(element.querySelectorAll('.nav-child')) as HTMLElement[];

      [home, courses, ...children].forEach(button => {
        expect(button.style.backgroundColor).toBe('transparent');
        expect(button.style.color).toBe('rgb(17, 17, 17)');
        expect(button.style.fontSize).toBe('18px');
        expect(button.style.fontWeight).toBe('400');
        expect(button.style.padding).toBe('8px 10px');
      });
      expect(children.map(child => child.textContent?.trim())).toEqual(['Sports Volunteerism', 'MY Bharat Volunteers']);
      expect(login.style.fontSize).toBe('14px');
    });

    it('limits the common button style to its five properties and lets an item override it', () => {
      const list = items();
      (list[0] as any).style = { fontSize: '20px' };
      renderHeader(full({}, {
        items: list,
        buttonStyle: { ...buttonStyle, borderColor: '#ff0000', width: '300px', height: '90px' },
      }));
      const [home, courses] = fixture.componentInstance.navigationItems;
      expect(home.styleMap['font-size']).toBe('20px');
      expect(home.styleMap['color']).toBe('#111111');
      expect(courses.styleMap['border-color']).toBe('');
      expect(courses.styleMap['width']).toBe('');
      expect(courses.styleMap['height']).toBe('');
    });

    it('keeps a separate Login style with all of its properties', () => {
      renderHeader(full());
      const login = fixture.componentInstance.navigationItems.find(item => item.type === 'login')!;
      expect(login.styleMap).toEqual({
        'background-color': '#ffffff', color: '#9A3412', 'font-size': '14px', 'font-weight': '400',
        'border-color': '#C2410C', 'border-width': '1px', 'border-radius': '8px',
        width: '86px', height: '40px', padding: '8px 16px',
      });
    });

    it('redirects Login to the portal and scrolls dropdown children to their sections', () => {
      const element = renderHeader({ ...full(), 'hero-section': { active: true } });
      const login = buttons(element)[2] as HTMLAnchorElement;
      expect(login.href).toBe('https://mybharat.gov.in/yuva_register');

      const hero = element.querySelector('#hero') as HTMLElement;
      hero.scrollIntoView = jest.fn();
      (buttons(element)[1] as HTMLButtonElement).click();
      fixture.detectChanges();
      (element.querySelector('.nav-child') as HTMLElement).click();
      expect(hero.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    });

    it('hides inactive items and dropdown children', () => {
      const element = renderHeader(full());
      expect(element.textContent).not.toContain('Hidden item');
      (buttons(element)[1] as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(element.textContent).not.toContain('Hidden child');
    });

    it('shows the brand and navigation side by side when both are active', () => {
      const header = renderHeader(full()).querySelector('header') as HTMLElement;
      expect(header.classList).toContain('has-header-brand');
      expect(header.classList).toContain('has-header-nav');
      expect(header.querySelector('.default-theme-logo-wrapper')).not.toBeNull();
      expect(header.querySelector('.nav-menu')).not.toBeNull();

      const stylesheet = readFileSync(`${__dirname}/mybharat-theme.component.scss`, 'utf8');
      expect(stylesheet).toMatch(/@media \(min-width: 1024px\)\s*{\s*\.header-navbar\.has-header-brand\.has-header-nav\s*{[^}]*flex:\s*1 1 0;/);
    });

    it('gives the full row to the brand when navigation is inactive', () => {
      const element = renderHeader(full({}, { active: false }));
      const header = element.querySelector('header') as HTMLElement;
      expect(header.classList).toContain('has-header-brand');
      expect(header.classList).not.toContain('has-header-nav');
      expect(element.querySelector('.nav-menu')).toBeNull();
      expect(element.querySelector('.nav-menu-toggle')).toBeNull();
      expect(element.querySelector('.default-theme-logo-wrapper')).not.toBeNull();
    });

    it('gives the full row to the navigation when header-navbar is inactive', () => {
      const element = renderHeader(full({ active: false }));
      const header = element.querySelector('header') as HTMLElement;
      expect(header.classList).not.toContain('has-header-brand');
      expect(header.classList).toContain('has-header-nav');
      expect(element.querySelector('.default-theme-logo-wrapper')).toBeNull();
      expect(element.querySelector('.nav-menu')).not.toBeNull();
      // The container values still apply to the header that holds the navigation.
      expect(header.style.getPropertyValue('--nav-height')).toBe('100px');
    });

    it('renders no header when both sections are inactive', () => {
      const element = renderHeader(full({ active: false }, { active: false }));
      expect(element.querySelector('header')).toBeNull();
      expect(element.querySelector('.default-theme-logo-wrapper')).toBeNull();
    });

    it('renders safely with missing or partial configuration', () => {
      let element = renderHeader({ navigation: { items: [{ label: 'Home', type: 'scroll', sectionId: 'hero' }] } });
      const home = element.querySelector('.nav-menu > a') as HTMLElement;
      expect(home.getAttribute('style')).toBeNull();
      expect(element.querySelector('.default-theme-logo-wrapper')).not.toBeNull();

      element = renderHeader({ 'header-navbar': { active: true }, navigation: { active: true, buttonStyle: null, loginStyle: null } });
      expect(element.querySelector('.nav-menu')).toBeNull();
      expect(element.querySelector('.default-theme-logo-wrapper')).not.toBeNull();

      element = renderHeader({ 'header-navbar': null, navigation: null });
      expect(element.querySelector('header')?.classList).not.toContain('header-navbar');
      expect(element.querySelector('.default-theme-logo-wrapper')).not.toBeNull();
    });
  });

  describe('API-driven volunteer information section', () => {
    const volunteerInformation = (overrides: Record<string, any> = {}) => ({
      enabled: true,
      accentColor: '#2F499F',
      heading: 'OUR VISION & STRATEGY',
      title: {
        highlight: 'Empowering Youth.',
        text: 'Building Leaders.',
        subText: "Shaping India's Future!",
      },
      titleStyle: {
        fontFamily: 'Arial', fontSize: '21px', color: '#123456', fontWeight: 650,
      },
      descriptionStyle: {
        fontFamily: 'Georgia', fontSize: '15px', color: '#654321', fontWeight: 400,
      },
      items: [
        { icon: '/assets/youth.svg', title: 'Youth Empowerment', description: 'Develop essential skills.' },
        { icon: '/assets/learning.svg', title: 'Experiential Learning', description: 'Learn through action.' },
        { icon: '/assets/leader.svg', title: 'Leadership', description: 'Build a stronger nation.' },
      ],
      image: { src: '/assets/volunteers.jpg', height: '338px', width: '572px' },
      ...overrides,
    });

    const renderVolunteerInformation = (section?: any): HTMLElement => {
      const config = tenant();
      if (section !== undefined) (config as any)['volunteer-information'] = section;
      initService.configDetails = config;
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it('renders only when the section is explicitly enabled', () => {
      let element = renderVolunteerInformation(volunteerInformation());
      expect(element.querySelector('#volunteer-information')).not.toBeNull();
      fixture.destroy();

      element = renderVolunteerInformation(volunteerInformation({ enabled: false }));
      expect(element.querySelector('#volunteer-information')).toBeNull();
    });

    it('centers the Vision section at its configured width with a 95% default', () => {
      let element = renderVolunteerInformation(volunteerInformation());
      expect((element.querySelector('#volunteer-information') as HTMLElement).style.width).toBe('95%');

      fixture.destroy();
      element = renderVolunteerInformation(volunteerInformation({ width: '92%' }));
      expect((element.querySelector('#volunteer-information') as HTMLElement).style.width).toBe('92%');
    });

    it.each([undefined, null])('does not render for missing or null configuration', section => {
      const element = renderVolunteerInformation(section);
      expect(element.querySelector('#volunteer-information')).toBeNull();
    });

    it('renders every configured item and separators only between items', () => {
      const element = renderVolunteerInformation(volunteerInformation());

      expect(element.querySelectorAll('.volunteer-information__item')).toHaveLength(3);
      expect(element.querySelectorAll('.volunteer-information__separator')).toHaveLength(2);
      expect(element.querySelectorAll('.volunteer-information__icon')).toHaveLength(3);
      expect(element.querySelector('.volunteer-information__heading')?.textContent)
        .toContain('Empowering Youth.');
      expect(element.querySelector('.volunteer-information__heading')?.textContent)
        .toContain("Shaping India's Future!");
    });

    it('uses one validated API color for highlighted text and both rule types', () => {
      const element = renderVolunteerInformation(volunteerInformation({ accentColor: '#123456' }));
      const heading = element.querySelector('.volunteer-information__heading') as HTMLElement;
      const highlight = element.querySelector('.volunteer-information__highlight') as HTMLElement;
      const separators = Array.from(
        element.querySelectorAll('.volunteer-information__separator')
      ) as HTMLElement[];
      const expectedColors = ['#123456', 'rgb(18, 52, 86)'];

      expect(fixture.componentInstance.volunteerInformationAccentColor).toBe('#123456');
      expect(expectedColors).toContain(heading.style.borderLeftColor);
      expect(expectedColors).toContain(highlight.style.color);
      separators.forEach(separator => {
        expect(expectedColors).toContain(separator.style.backgroundColor);
      });
    });

    it('applies the common title and description styles to every item', () => {
      const element = renderVolunteerInformation(volunteerInformation());
      const titles = Array.from(element.querySelectorAll('.volunteer-information__item-title')) as HTMLElement[];
      const descriptions = Array.from(
        element.querySelectorAll('.volunteer-information__item-description')
      ) as HTMLElement[];

      titles.forEach(title => {
        expect(title.style.fontFamily).toBe('Arial');
        expect(title.style.fontSize).toBe('21px');
        expect(title.style.color).toBe('rgb(18, 52, 86)');
        expect(title.style.fontWeight).toBe('650');
      });
      descriptions.forEach(description => {
        expect(description.style.fontFamily).toBe('Georgia');
        expect(description.style.fontSize).toBe('15px');
        expect(description.style.color).toBe('rgb(101, 67, 33)');
        expect(description.style.fontWeight).toBe('400');
      });
    });

    it('accepts intermediate API font weights', () => {
      const element = renderVolunteerInformation(volunteerInformation({
        titleStyle: { fontFamily: 'Poppins', fontWeight: 550 },
        descriptionStyle: { fontFamily: 'Poppins', fontWeight: 500 },
      }));
      expect((element.querySelector('.volunteer-information__item-title') as HTMLElement).style.fontWeight)
        .toBe('550');
      expect((element.querySelector('.volunteer-information__item-description') as HTMLElement).style.fontWeight)
        .toBe('500');
    });

    it('renders safe dynamic images with API-configured dimensions', () => {
      const element = renderVolunteerInformation(volunteerInformation());
      const icon = element.querySelector('.volunteer-information__icon') as HTMLImageElement;
      const image = element.querySelector('.volunteer-information__image') as HTMLImageElement;
      const imageFrame = element.querySelector('.volunteer-information__image-frame') as HTMLElement;

      expect(icon.getAttribute('src')).toBe('/assets/youth.svg');
      expect(image.getAttribute('src')).toBe('/assets/volunteers.jpg');
      expect(image.style.width).toBe('572px');
      expect(image.style.height).toBe('338px');
      expect(imageFrame.style.width).toBe('572px');
    });

    it('removes a failed Vision image block and centers the remaining content', () => {
      const element = renderVolunteerInformation(volunteerInformation());
      const image = element.querySelector('.volunteer-information__image') as HTMLImageElement;

      image.dispatchEvent(new Event('error'));
      fixture.detectChanges();

      expect(element.querySelector('.volunteer-information__image-frame')).toBeNull();
      expect(element.querySelector('.volunteer-information__layout')?.classList).toContain('without-image');
    });

    it('handles empty items and falls back for invalid optional styles and dimensions', () => {
      const element = renderVolunteerInformation(volunteerInformation({
        accentColor: 'invalid',
        titleStyle: { fontSize: 'invalid', color: 'invalid' },
        descriptionStyle: null,
        items: [],
        image: { src: '/assets/volunteers.jpg', width: 'invalid', height: 'invalid' },
      }));
      const image = element.querySelector('.volunteer-information__image') as HTMLImageElement;

      expect(element.querySelector('.volunteer-information__item')).toBeNull();
      expect(element.querySelector('.volunteer-information__separator')).toBeNull();
      expect(fixture.componentInstance.volunteerInformationTitleStyle['font-size']).toBe('20px');
      expect(fixture.componentInstance.volunteerInformationTitleStyle.color).toBe('#262626');
      expect(fixture.componentInstance.volunteerInformationAccentColor).toBe('#2F499F');
      expect(fixture.componentInstance.volunteerInformationDescriptionStyle['font-size']).toBe('16px');
      expect(image.style.width).toBe('572px');
      expect(image.style.height).toBe('338px');
    });

    it('handles a missing items array without rendering empty item markup', () => {
      const config = volunteerInformation();
      delete (config as any).items;
      const element = renderVolunteerInformation(config);

      expect(element.querySelector('.volunteer-information__items')).toBeNull();
      expect(element.querySelector('.volunteer-information__separator')).toBeNull();
    });

    it('rejects unsafe image URLs without dropping valid text content', () => {
      const element = renderVolunteerInformation(volunteerInformation({
        items: [{ icon: 'javascript:alert(1)', title: 'Safe title', description: 'Safe description' }],
        image: { src: 'data:text/html,bad', width: '572px', height: '338px' },
      }));

      expect(element.querySelector('.volunteer-information__icon')).toBeNull();
      expect(element.querySelector('.volunteer-information__image-frame')).toBeNull();
      expect(element.querySelector('.volunteer-information__item-title')?.textContent).toContain('Safe title');
    });

    it('keeps the layout responsive from small mobile through large desktop', () => {
      const stylesheet = readFileSync(`${__dirname}/mybharat-theme.component.scss`, 'utf8');

      expect(stylesheet).toMatch(/\.volunteer-information\s*{[\s\S]*?overflow:\s*hidden;/);
      expect(stylesheet).toMatch(/&__layout\s*{[\s\S]*?max-width:\s*100%;/);
      expect(stylesheet).toMatch(/grid-template-columns:\s*minmax\(0, 44\.2%\) minmax\(0, 1fr\);/);
      expect(stylesheet).toMatch(/@media \(max-width: 1023\.98px\)[\s\S]*?grid-template-columns:\s*minmax\(0, 1fr\);/);
      expect(stylesheet).toMatch(/@media \(max-width: 639\.98px\)[\s\S]*?padding:\s*48px 0;/);
      expect(stylesheet).toMatch(/&__separator\s*{[\s\S]*?width:\s*100%;[\s\S]*?height:\s*1px;[\s\S]*?min-height:\s*1px;[\s\S]*?margin:\s*16px 0;/);
      expect(stylesheet).not.toMatch(/&__separator\s*{[\s\S]*?background[^;}]*!important;/);
      expect(stylesheet).toMatch(/&__image\s*{[\s\S]*?width:\s*100% !important;[\s\S]*?height:\s*auto !important;/);
    });
  });

  describe('API-driven footer section', () => {
    const footerConfig = (overrides: Record<string, any> = {}) => ({
      enabled: true,
      backgroundColor: '#19006B',
      fontSize: '14px',
      logo: {
        src: '/assets/images/india-flag.svg', alt: 'Government of India flag',
        width: '26px', height: '14px',
      },
      leftText: 'Government of India',
      items: ['Toll Free : 14472 Or 18002122729', 'support.mybharat.gov.in', 'अ'],
      ...overrides,
    });

    const renderFooter = (section?: any, key = 'footer-section'): HTMLElement => {
      const config = tenant();
      if (section !== undefined) (config as any)[key] = section;
      initService.configDetails = config;
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it('renders dynamic logo and text only when explicitly enabled', () => {
      const element = renderFooter(footerConfig());
      const logo = element.querySelector('.footer-strip__logo') as HTMLImageElement;

      expect(element.querySelector('#footer-strip')).not.toBeNull();
      expect(element.querySelector('.footer-strip__left-text')?.textContent)
        .toContain('Government of India');
      expect(element.querySelectorAll('.footer-strip__item')).toHaveLength(3);
      expect(logo.getAttribute('src')).toBe('/assets/images/india-flag.svg');
      expect(logo.getAttribute('alt')).toBe('Government of India flag');
    });

    it.each([undefined, null, { enabled: false }])(
      'stays hidden for missing, null or disabled configuration', section => {
        const element = renderFooter(section);
        expect(element.querySelector('#footer-strip')).toBeNull();
      }
    );

    it('applies only the supported API styles with validated fallbacks', () => {
      let element = renderFooter(footerConfig({
        backgroundColor: '#123456', fontSize: '16px',
        logo: { src: '/flag.svg', width: '30px', height: '18px' },
      }));
      let footer = element.querySelector('#footer-strip') as HTMLElement;
      let inner = element.querySelector('.footer-strip__inner') as HTMLElement;
      let logo = element.querySelector('.footer-strip__logo') as HTMLImageElement;

      expect(fixture.componentInstance.footerStyle['background-color']).toBe('#123456');
      expect(footer.style.backgroundColor).toBe('rgb(18, 52, 86)');
      expect(inner.style.fontSize).toBe('16px');
      expect(logo.style.width).toBe('30px');
      expect(logo.style.height).toBe('18px');
      fixture.destroy();

      element = renderFooter(footerConfig({
        backgroundColor: 'invalid', fontSize: 'invalid',
        logo: { src: 'javascript:bad', width: 'invalid', height: 'invalid' },
        items: [null, '', 'Visible item'],
      }));
      expect(fixture.componentInstance.footerStyle['background-color']).toBe('#19006B');
      expect(fixture.componentInstance.footerTextStyle['font-size']).toBe('14px');
      expect(fixture.componentInstance.footerLogo.style.width).toBe('26px');
      expect(fixture.componentInstance.footerLogo.style.height).toBe('14px');
      expect(element.querySelector('.footer-strip__logo')).toBeNull();
      expect(element.querySelectorAll('.footer-strip__item')).toHaveLength(1);
    });

    it('keeps reading the former custom-footer-section key, preferring footer-section', () => {
      let element = renderFooter(footerConfig({ leftText: 'Former key' }), 'custom-footer-section');
      expect(element.querySelector('.footer-strip__left-text')?.textContent).toContain('Former key');
      fixture.destroy();

      const config = tenant();
      Object.assign(config, {
        'footer-section': footerConfig({ leftText: 'Current key' }),
        'custom-footer-section': footerConfig({ leftText: 'Former key' }),
      });
      initService.configDetails = config;
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      element = fixture.nativeElement as HTMLElement;
      expect(element.querySelectorAll('#footer-strip')).toHaveLength(1);
      expect(element.querySelector('.footer-strip__left-text')?.textContent).toContain('Current key');
      fixture.destroy();

      Object.assign(config, { 'footer-section': { ...footerConfig(), enabled: false } });
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).querySelector('#footer-strip')).toBeNull();
    });

    it('keeps the footer content responsive without exposing layout controls in the API', () => {
      const stylesheet = readFileSync(`${__dirname}/mybharat-theme.component.scss`, 'utf8');

      expect(stylesheet).toMatch(/\.footer-strip\s*{[\s\S]*?width:\s*100%;[\s\S]*?min-height:\s*36px;/);
      expect(stylesheet).toMatch(/@media \(max-width: 768px\)[\s\S]*?\.footer-strip\s*{[\s\S]*?flex-wrap:\s*wrap;/);
      expect(stylesheet).toMatch(/@media \(max-width: 425px\)[\s\S]*?\.footer-strip\s*{[\s\S]*?flex-direction:\s*column;/);
    });
  });

  describe('API-driven showcased courses', () => {
    const courseStrip = (overrides: Record<string, any> = {}) => ({
      active: true,
      key: 'sportsVolunteerCourses',
      sectionId: 'sports-volunteer-courses',
      title: 'Courses for Sports Volunteerism',
      viewMoreUrl: { path: '/page/learn', queryParams: { playlistId: 'sports-playlist' } },
      request: { apiUrl: '/api/playList/v2/read/sports-group/sports-playlist' },
      ...overrides,
    });
    const commonStyle = {
      height: 'auto', width: '90%', backgroundColor: '#ffffff', titleColor: '#314B96',
      titleFontSize: '20px', titleFontWeight: '700', titleUnderlineColor: '#314B96',
      titleUnderlineWidth: '100%', descriptionColor: '#C75A00', descriptionFontSize: '13px',
      descriptionFontWeight: '400', descriptionTextAlignment: 'left',
    };
    const courses = (strips: any[], extra: Record<string, any> = {}) => ({ active: true, styleData: commonStyle, strips, ...extra });

    const renderCourses = (section: any, key = 'showcasedCourses', content: Record<string, any> = {}): HTMLElement => {
      const config = tenant();
      Object.assign(config.content, content, section === undefined ? {} : { [key]: section });
      initService.configDetails = config;
      fixture = TestBed.createComponent(MybharatThemeComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };
    const stripSections = (element: HTMLElement) =>
      Array.from(element.querySelectorAll('.showcased-course-strip')) as HTMLElement[];

    it('renders two active strips with independent keys, section IDs, requests and See All contracts', () => {
      const myBharat = courseStrip({
        key: 'myBharatVolunteerCourses',
        sectionId: 'mybharat-volunteer-courses',
        title: 'Courses for MYBharat Volunteers',
        request: { apiUrl: '/api/playList/v2/read/mybharat-group/mybharat-playlist' },
        viewMoreUrl: { path: '/page/learn', queryParams: { playlistId: 'mybharat-playlist' } },
      });
      const element = renderCourses(courses([myBharat, courseStrip()]));
      const sections = stripSections(element);
      const widgets = element.querySelectorAll('sb-uic-content-strip-with-tabs') as NodeListOf<any>;

      expect(sections.map(section => section.id)).toEqual(['mybharat-volunteer-courses', 'sports-volunteer-courses']);
      expect(sections.map(section => section.getAttribute('data-strip-key')))
        .toEqual(['myBharatVolunteerCourses', 'sportsVolunteerCourses']);
      expect(widgets[0].widgetData.strips[0].request.apiUrl).toContain('mybharat-playlist');
      expect(widgets[1].widgetData.strips[0].request.apiUrl).toContain('sports-playlist');
      expect(widgets[1].widgetData.strips[0].viewMoreUrl).toEqual({
        viewMoreText: 'SEE ALL COURSES', path: '/page/learn', queryParams: { playlistId: 'sports-playlist' },
      });
      expect(widgets[0].widgetData).not.toBe(widgets[1].widgetData);
    });

    it('fills the shared strip configuration from component defaults', () => {
      renderCourses(courses([courseStrip()]));
      const resolved = fixture.componentInstance.showcasedCourseStrips[0].widgetData.strips[0];

      expect(resolved).toMatchObject({
        key: 'sportsVolunteerCourses',
        disableTranslate: true,
        type: 'learningContent',
        sliderConfig: { showNavs: true, showDots: true, maxWidgets: 100, showNavsSpacing: true },
        stripConfig: { cardSubType: 'card-portrait-lib', hideShowAll: true, publicCard: { baseUrl: 'https://example.com' } },
        loader: true,
        loaderConfig: { cardSubType: 'card-portrait-lib-skeleton' },
        tabs: [],
        filters: [],
        stripRequestType: 'get',
        stripRequestFor: 'search',
        onTabClickRequest: false,
        request: {
          apiUrl: '/api/playList/v2/read/sports-group/sports-playlist',
          playlistRead: { type: 'ORG_FEATURED_COURSES' },
        },
      });
    });

    it('lets a strip override the defaults and keeps each strip on its own copy', () => {
      renderCourses(courses([
        courseStrip({
          sliderConfig: { maxWidgets: 12 },
          stripConfig: { hideShowAll: false },
          viewMoreUrl: { path: '/see-all', viewMoreText: 'VIEW ALL' },
          request: { apiUrl: '/api/custom', playlistRead: { type: 'OTHER' } },
        }),
        courseStrip({ key: 'second', sectionId: 'second' }),
      ]));
      const [first, second] = fixture.componentInstance.showcasedCourseStrips
        .map(strip => strip.widgetData.strips[0]);

      expect(first.sliderConfig).toEqual({ maxWidgets: 12 });
      expect(first.stripConfig).toMatchObject({ cardSubType: 'card-portrait-lib', hideShowAll: false });
      expect(first.viewMoreUrl.viewMoreText).toBe('VIEW ALL');
      expect(first.request.playlistRead).toEqual({ type: 'OTHER' });
      expect(first.tabs).not.toBe(second.tabs);
      expect(first.sliderConfig).not.toBe(second.sliderConfig);
    });

    it('applies the common styleData to every strip, including ones added later', () => {
      const element = renderCourses(courses([
        courseStrip(),
        courseStrip({ key: 'future', sectionId: 'future', description: 'New strip' }),
      ]));
      const sections = stripSections(element);

      sections.forEach(section => {
        expect(section.style.getPropertyValue('--course-strip-width')).toBe('90%');
        expect(section.style.getPropertyValue('--course-strip-height')).toBe('auto');
        expect(section.style.getPropertyValue('--course-strip-background')).toBe('#ffffff');
        expect(section.style.getPropertyValue('--course-title-color')).toBe('#314B96');
        expect(section.style.getPropertyValue('--course-title-size')).toBe('20px');
        expect(section.style.getPropertyValue('--course-title-weight')).toBe('700');
        expect(section.style.getPropertyValue('--course-title-underline')).toBe('#314B96');
        expect(section.style.getPropertyValue('--course-title-underline-width')).toBe('100%');
        expect(section.style.getPropertyValue('--course-description-color')).toBe('#C75A00');
        expect(section.style.getPropertyValue('--course-description-size')).toBe('13px');
        expect(section.style.getPropertyValue('--course-description-weight')).toBe('400');
        expect(section.style.getPropertyValue('--course-description-align')).toBe('left');
      });
    });

    it('lets a strip override the common style and drops invalid values to the stylesheet defaults', () => {
      const element = renderCourses(courses([
        courseStrip({ styleData: { width: '80%', descriptionTextAlignment: 'center' } }),
        courseStrip({
          key: 'invalid', sectionId: 'invalid',
          styleData: {
            height: 'not-css', titleColor: '', titleFontSize: null, titleUnderlineWidth: 'not-a-width',
            descriptionColor: 'nope', descriptionFontSize: 'big', descriptionTextAlignment: 'middle',
          },
        }),
      ]));
      const [first, second] = stripSections(element);

      expect(first.style.getPropertyValue('--course-strip-width')).toBe('80%');
      expect(first.style.getPropertyValue('--course-description-align')).toBe('center');
      expect(first.style.getPropertyValue('--course-title-color')).toBe('#314B96');
      ['--course-strip-height', '--course-title-color', '--course-title-size',
        '--course-title-underline-width', '--course-description-color',
        '--course-description-size', '--course-description-align',
      ].forEach(property => expect(second.style.getPropertyValue(property)).toBe(''));
      expect(second.style.getPropertyValue('--course-strip-width')).toBe('90%');
    });

    it('keeps the stylesheet defaults for configs without styleData', () => {
      const element = renderCourses({ active: true, strips: [courseStrip()] });
      const section = stripSections(element)[0];
      expect(section.getAttribute('style') ?? '').not.toContain('--course');

      const stylesheet = readFileSync(`${__dirname}/mybharat-theme.component.scss`, 'utf8');
      expect(stylesheet).toMatch(/width:\s*var\(--course-strip-width, 100%\)/);
      expect(stylesheet).toMatch(/background-color:\s*var\(--course-strip-background, #fff\)/);
      expect(stylesheet).toMatch(/font-size:\s*var\(--course-title-size, 20px\)/);
      expect(stylesheet).toMatch(/background-size:\s*var\(--course-title-underline-width, 100%\) 3px/);
      expect(stylesheet).toMatch(/\.showcased-course-heading-row\s*{[\s\S]*?display:\s*flex;[\s\S]*?align-items:\s*baseline;/);
      expect(stylesheet).toMatch(/\.showcased-course-description\s*{[\s\S]*?color:\s*var\(--course-description-color, #c75a00\);[\s\S]*?font-size:\s*var\(--course-description-size, 13px\);[\s\S]*?font-weight:\s*var\(--course-description-weight, 400\);[\s\S]*?text-align:\s*var\(--course-description-align, left\);/);
    });

    it('renders a description only for strips that have one', () => {
      const element = renderCourses(courses([
        courseStrip({ description: 'Build practical volunteering skills.' }),
        courseStrip({ key: 'blank', sectionId: 'blank', description: '   ' }),
        courseStrip({ key: 'none', sectionId: 'none' }),
      ]));
      const sections = stripSections(element);

      expect(sections[0].querySelector('.showcased-course-title')?.textContent)
        .toContain('Courses for Sports Volunteerism');
      expect(sections[0].querySelector('.showcased-course-description')?.textContent)
        .toContain('Build practical volunteering skills.');
      expect(sections[1].querySelector('.showcased-course-description')).toBeNull();
      expect(sections[2].querySelector('.showcased-course-description')).toBeNull();
    });

    it('renders only individually active strips', () => {
      const element = renderCourses(courses([
        courseStrip(),
        courseStrip({ active: false, key: 'inactiveStrip', sectionId: 'inactive-strip' }),
        courseStrip({ active: undefined, key: 'noFlag', sectionId: 'no-flag' }),
      ]));

      expect(stripSections(element).map(section => section.id)).toEqual(['sports-volunteer-courses']);
    });

    it('does not mutate the Form API object', () => {
      const section = courses([courseStrip()]);
      const original = JSON.parse(JSON.stringify(section));
      renderCourses(section);

      expect(section).toEqual(original);
    });

    it('ignores missing, inactive, empty and invalid configurations', () => {
      const cases = [
        undefined,
        null,
        { strips: [courseStrip()] },
        courses([courseStrip()], { active: false }),
        courses([]),
        courses([courseStrip({ key: '', sectionId: 'invalid id' })]),
        courses([courseStrip({ title: '  ' })]),
      ];
      cases.forEach(section => {
        expect(renderCourses(section).querySelector('.showcased-course-strip')).toBeNull();
        fixture.destroy();
      });
    });

    it('rejects duplicate keys or section IDs so strip state cannot collide', () => {
      const element = renderCourses(courses([
        courseStrip(),
        courseStrip({ sectionId: 'another-section' }),
        courseStrip({ key: 'anotherKey', sectionId: 'sports-volunteer-courses' }),
      ]));

      expect(stripSections(element)).toHaveLength(1);
    });

    it('keeps reading the former custom-showcasedCourses key and its strip-level values', () => {
      const legacy = {
        active: true,
        stripWidgetData: {
          strips: [courseStrip({
            titleUnderlineWidth: '40%',
            styleData: { titleColor: '#123456', descriptionTextColor: '#654321' },
            viewMoreUrl: { path: '/page/learn', viewMoreText: 'SEE ALL COURSES' },
          })],
        },
      };
      const element = renderCourses(legacy, 'custom-showcasedCourses');
      const section = stripSections(element)[0];
      const resolved = fixture.componentInstance.showcasedCourseStrips[0].widgetData.strips[0];

      expect(section.id).toBe('sports-volunteer-courses');
      expect(section.style.getPropertyValue('--course-title-underline-width')).toBe('40%');
      expect(section.style.getPropertyValue('--course-title-color')).toBe('#123456');
      expect(section.style.getPropertyValue('--course-description-color')).toBe('#654321');
      expect(resolved.stripConfig.publicCard.baseUrl).toBe('https://example.com');
    });

    it('ignores a default-theme showcasedCourses block and prefers the current key', () => {
      const legacy = { active: true, stripWidgetData: { strips: [courseStrip({ title: 'Former' })] } };
      let element = renderCourses(legacy, 'custom-showcasedCourses', {
        showcasedCourses: { active: true, stripWidgetData: { strips: [{ stripConfig: {} }] } },
      });
      expect(stripSections(element).map(section => section.textContent?.trim())).toEqual(['Former']);
      fixture.destroy();

      element = renderCourses(legacy, 'custom-showcasedCourses', {
        showcasedCourses: courses([courseStrip({ title: 'Current' })]),
      });
      expect(stripSections(element).map(section => section.querySelector('h2')?.textContent?.trim()))
        .toEqual(['Current']);
    });

    it('shows one complete course card per slide at 425px and below', () => {
      const stylesheet = readFileSync(`${__dirname}/mybharat-theme.component.scss`, 'utf8');
      const narrowScreenRule = stylesheet.match(
        /@media \(max-width: 425px\)\s*{([\s\S]*?)\n}\n\n\/\*\*/
      );

      expect(narrowScreenRule).not.toBeNull();
      expect(narrowScreenRule![1]).toMatch(/\.showcased-course-strip\s*{\s*width:\s*100%;/);
      expect(narrowScreenRule![1]).toMatch(/\.showcased-course-strip-content\s*{[\s\S]*?padding-right:\s*0;[\s\S]*?padding-left:\s*0;/);
      expect(narrowScreenRule![1]).toMatch(/\.horizontal-scroll-content\s*>\s*\*\s*{[\s\S]*?flex:\s*0 0 100%;[\s\S]*?min-width:\s*100%;/);
      expect(narrowScreenRule![1]).toMatch(/scroll-snap-align:\s*start;/);
      expect(narrowScreenRule![1]).toMatch(/sb-uic-card-portrait\s*{[\s\S]*?width:\s*min\(245px, 100%\);[\s\S]*?max-width:\s*100%;/);
      expect(narrowScreenRule![1]).toMatch(/\.card-standard-container\s*{[\s\S]*?width:\s*100%;[\s\S]*?max-width:\s*100%;/);
      expect(narrowScreenRule![1]).toMatch(/\.card-img\s*{[\s\S]*?width:\s*100%;[\s\S]*?min-width:\s*0;/);
    });

    it('keeps the scroller arrows next to the cards by sizing the scroller to its content', () => {
      const stylesheet = readFileSync(`${__dirname}/mybharat-theme.component.scss`, 'utf8');
      const wideScreenRule = stylesheet.match(/@media \(min-width: 426px\)\s*{([\s\S]*?)\n}/);

      expect(wideScreenRule).not.toBeNull();
      expect(wideScreenRule![1]).toMatch(
        /\.showcased-course-strip sb-uic-content-strip-with-tabs \.horizontal-scroll-container\s*{[\s\S]*?width:\s*fit-content;[\s\S]*?max-width:\s*100%;/
      );
    });
  });
});
