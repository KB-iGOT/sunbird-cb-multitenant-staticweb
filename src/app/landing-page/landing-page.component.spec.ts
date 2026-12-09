import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { readFileSync } from 'fs';
import { EventService } from '../services/event.service';
import { InitService } from '../services/init.service';
import { TenantService } from '../services/tenant.service';
import { LandingPageComponent } from './landing-page.component';

describe('LandingPageComponent statistics', () => {
  let fixture: ComponentFixture<LandingPageComponent>;
  let initService: {
    configDetails: any;
    appConfig: { portalURL: string; customPortalURL: string; telmetryUrl: string };
  };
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
        customPortalURL: 'https://mybharat.gov.in',
        telmetryUrl: 'https://example.com',
      },
    };
    router = { url: '/', navigateByUrl: jest.fn().mockResolvedValue(true) };

    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule],
      declarations: [LandingPageComponent],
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
        { provide: EventService, useValue: { dispatchChatbotEvent: jest.fn() } },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
  });

  const render = (statisticsStyle: Record<string, any> = {}): HTMLElement => {
    initService.configDetails = tenant(statisticsStyle);
    fixture = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  afterEach(() => {
    if (fixture) {
      fixture.destroy();
    }
  });

  it('keeps the original statistic styles when API styling is absent', () => {
    const element = render();
    const strip = element.querySelector('.flex.mt-12') as HTMLElement;
    const counter = element.querySelector('.stat-counter') as HTMLElement;
    const value = counter.children[0] as HTMLElement;
    const label = counter.children[1] as HTMLElement;

    expect(strip.style.justifyContent).toBe('center');
    expect(counter.classList).toContain('text-left');
    expect(value.classList).toContain('text-3xl');
    expect(label.classList).toContain('text-blue-200');
    expect(label.classList).toContain('text-sm');
    expect(value.getAttribute('style')).toBeNull();
    expect(label.getAttribute('style')).toBeNull();
  });

  it('applies statistic styles supplied by the API', () => {
    const element = render({
      volunteer_strip_alignment: 'right',
      volunteeer_strip_title: {
        fontSize: '40px',
        textColor: 'rgb(18, 52, 86)',
        alignment: 'center',
      },
      volunteer_strip_text: {
        fontSize: '16px',
        textColor: 'rgb(101, 67, 33)',
        alignment: 'right',
      },
    });
    const strip = element.querySelector('.flex.mt-12') as HTMLElement;
    const counter = element.querySelector('.stat-counter') as HTMLElement;
    const value = counter.children[0] as HTMLElement;
    const label = counter.children[1] as HTMLElement;

    expect(strip.style.justifyContent).toBe('right');
    expect(value.style.fontSize).toBe('40px');
    expect(value.style.color).toBe('rgb(18, 52, 86)');
    expect(value.style.textAlign).toBe('center');
    expect(label.style.fontSize).toBe('16px');
    expect(label.style.color).toBe('rgb(101, 67, 33)');
    expect(label.style.textAlign).toBe('right');
  });

  it('wraps extra statistics within the responsive strip', () => {
    const statistics = Array.from({ length: 8 }, (_, index) => ({
      value: `${index + 1}+`,
      label: `Statistic ${index + 1}`,
    }));
    const element = render({ statistics });
    const strip = element.querySelector('.statistics-strip') as HTMLElement;
    const counters = element.querySelectorAll('.stat-counter');

    expect(strip.classList).toContain('lg:flex');
    expect(strip.classList).toContain('lg:flex-wrap');
    expect(strip.classList).toContain('w-full');
    expect(counters).toHaveLength(8);
    expect(counters[0].classList).toContain('lg:flex-none');
    expect(counters[0].classList).toContain('lg:w-36');
  });

  it('applies normalized logo dimensions from branding', () => {
    const config = tenant();
    Object.assign(config.branding, { height: '50px;;;', width: '200px;' });
    initService.configDetails = config;
    fixture = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();

    const logo = fixture.nativeElement.querySelector('.landing-page-logo') as HTMLElement;
    expect(logo.style.height).toBe('50px');
    expect(logo.style.width).toBe('200px');
  });

  it('removes long trailing CSS terminators without regex backtracking', () => {
    expect((LandingPageComponent as any).stripCssTerminators(`50px${';'.repeat(10_000)}`)).toBe('50px');
    expect((LandingPageComponent as any).stripCssTerminators('  75%;;;  ')).toBe('75%');
    expect((LandingPageComponent as any).stripCssTerminators('')).toBe('');
  });

  it('falls back independently for missing or invalid logo dimensions', () => {
    const config = tenant();
    Object.assign(config.branding, { height: 'invalid', width: '200px' });
    initService.configDetails = config;
    fixture = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();

    const logo = fixture.nativeElement.querySelector('.landing-page-logo') as HTMLElement;
    expect(logo.style.height).toBe('');
    expect(logo.classList).toContain('h-12');
    expect(logo.style.width).toBe('200px');
    expect(logo.classList).toContain('w-auto');
  });

  it('applies branding header dimensions without requiring custom navigation', () => {
    const config = tenant();
    Object.assign(config.branding, {
      headerWidth: '80%;', headerPaddingHorizontal: '32px;', headerPaddingVertical: '12px;',
    });
    initService.configDetails = config;
    fixture = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();

    const header = fixture.nativeElement.querySelector('.landing-page-header') as HTMLElement;
    expect(header.style.width).toBe('80%');
    expect(header.style.paddingLeft).toBe('32px');
    expect(header.style.paddingRight).toBe('32px');
    expect(header.style.paddingTop).toBe('12px');
    expect(header.style.paddingBottom).toBe('12px');
    expect(header.classList).toContain('has-custom-header-width');
    expect(header.classList).toContain('has-branding-header-padding-y');
    expect(header.classList).not.toContain('custom-header-navbar');
  });

  it('preserves the existing balanced header when branding.headerWidth is missing or invalid', () => {
    let element = render();
    let header = element.querySelector('.landing-page-header') as HTMLElement;
    expect(header.style.width).toBe('');
    expect(header.style.paddingLeft).toBe('');
    expect(header.style.paddingTop).toBe('');
    expect(header.classList).not.toContain('has-custom-header-width');
    expect(header.classList).not.toContain('has-branding-header-padding-y');
    expect(header.classList).toContain('container-balanced');

    const config = tenant();
    Object.assign(config.branding, {
      headerWidth: 'not-a-width', headerPaddingHorizontal: 'bad', headerPaddingVertical: 'bad',
    });
    initService.configDetails = config;
    fixture = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();
    header = fixture.nativeElement.querySelector('.landing-page-header') as HTMLElement;
    expect(header.style.width).toBe('');
    expect(header.style.paddingLeft).toBe('');
    expect(header.style.paddingTop).toBe('');
    expect(header.classList).not.toContain('has-custom-header-width');
    expect(header.classList).not.toContain('has-branding-header-padding-y');
  });

  it('keeps the existing showcased-course card config and injects its portal base URL', () => {
    const config = tenant();
    (config.content as any).showcasedCourses = {
      title: 'Featured Courses',
      stripWidgetData: {
        strips: [{
          stripConfig: { cardSubType: 'card-portrait-lib', hideShowAll: true },
        }],
      },
    };
    initService.configDetails = config;
    fixture = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();

    const stripConfig = (fixture.componentInstance.tenant!.content as any)
      .showcasedCourses.stripWidgetData.strips[0].stripConfig;
    expect(stripConfig.cardSubType).toBe('card-portrait-lib');
    expect(stripConfig.hideShowAll).toBe(true);
    expect(stripConfig.publicCard).toEqual({ baseUrl: 'https://example.com' });
  });

  it('normalizes incomplete API slider banners without replacing configured sizes', () => {
    const config = tenant();
    (config.content as any).sliderData = {
      sliders: [
        { banners: { m: '/middle.jpg', xl: '/desktop.jpg' } },
        { banners: { xs: '/mobile.jpg' } },
        { banners: {} },
        {},
      ],
    };
    initService.configDetails = config;
    fixture = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();

    const sliders = (fixture.componentInstance.tenant!.content as any).sliderData.sliders;
    expect(sliders[0].banners).toEqual({
      xs: '/desktop.jpg', s: '/desktop.jpg', m: '/middle.jpg',
      l: '/desktop.jpg', xl: '/desktop.jpg', xxl: '/desktop.jpg',
    });
    expect(sliders[1].banners).toEqual({
      xs: '/mobile.jpg', s: '/mobile.jpg', m: '/mobile.jpg',
      l: '/mobile.jpg', xl: '/mobile.jpg', xxl: '/mobile.jpg',
    });
    expect(sliders[2].banners).toEqual({});
    expect(sliders[3].banners).toBeUndefined();
  });

  it('keeps only enabled legacy navigation items and preserves their configured actions', () => {
    const config = tenant();
    (config as any).navigation = [
      { label: 'Inactive', active: false, type: 'link', url: '/inactive' },
      { label: 'Disabled', enable: false, type: 'link', url: '/disabled' },
      { label: 'Not enabled', enabled: false, type: 'link', url: '/not-enabled' },
      { label: 'Home', type: 'scroll', url: '#hero' },
      { label: 'Phone', type: 'copy', copyText: '011-123', copiedLabel: 'Copied number' },
      { label: 'Language' },
      { label: 'About', url: '/about', newTab: false },
    ];
    initService.configDetails = config;
    fixture = TestBed.createComponent(LandingPageComponent);
    fixture.detectChanges();

    const items = fixture.componentInstance.navItems;
    expect(items.map(item => item.label)).toEqual(['Home', 'Phone', 'Language', 'About']);
    expect(items[0]).toMatchObject({ type: 'scroll', sectionId: 'hero' });
    expect(items[1]).toMatchObject({
      type: 'copy', copyText: '011-123', copiedLabel: 'Copied number',
    });
    expect(items[2].type).toBe('language');
    expect(items[3]).toMatchObject({ type: 'link', url: '/about', newTab: false });
  });

  it('renders the hooks used by the responsive photo gallery styles', () => {
    const images = Array.from({ length: 5 }, (_, index) => ({
      url: `/gallery-${index + 1}.jpg`,
      alt: `Gallery image ${index + 1}`,
      caption: `Gallery caption ${index + 1}`,
    }));
    const element = render({
      photoGallery: {
        title: 'Learn. Build.\nEnhance capabilities.',
        description: 'Responsive gallery description',
        images,
      },
    });

    expect(element.querySelector('.photo-gallery-grid')).not.toBeNull();
    expect(element.querySelector('.photo-gallery-copy')).not.toBeNull();
    expect(element.querySelector('.photo-gallery-title-accent > .photo-gallery-heading')).not.toBeNull();
    expect(element.querySelector('.photo-gallery-grid > .gallery-resonsive')).not.toBeNull();
  });

  it('keeps the photo gallery centered across the complete mobile breakpoint', () => {
    const stylesheet = readFileSync(`${__dirname}/landing-page.component.scss`, 'utf8');
    const mobileStart = stylesheet.indexOf('@media (max-width: 767.98px)');
    const mobileEnd = stylesheet.indexOf('/**', mobileStart);
    const mobileStyles = stylesheet.slice(mobileStart, mobileEnd);

    expect(mobileStart).toBeGreaterThan(-1);
    expect(mobileStyles).toMatch(
      /\.photo-gallery-grid\s*{\s*row-gap:\s*1rem;\s*column-gap:\s*0;\s*}/
    );
    expect(mobileStyles).toMatch(
      /\.gallery-resonsive\s*{[\s\S]*?grid-column:\s*1\s*\/\s*-1;[\s\S]*?width:\s*calc\(100%\s*-\s*2rem\);[\s\S]*?margin-right:\s*auto;[\s\S]*?margin-left:\s*auto;/
    );
  });

  describe('configuration-driven custom header navigation', () => {
    const customHeader = () => ({
      active: true,
      height: '80px',
      backgroundColor: '#ffffff',
      paddingHorizontal: '24px',
      navigationButtonSpacing: '18px',
      dropdownWidth: '260px',
      dropdownBorderRadius: '0 0 10px 10px',
    });
    const customNavigation = () => ([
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

    const renderCustom = (overrides: Record<string, any> = {}): HTMLElement => {
      const config = tenant();
      (config.content as any).loginButton = { text: 'Login', link: 'yuva_register' };
      Object.assign(config, {
        'custom-header-navbar': customHeader(),
        'custom-navigation': customNavigation(),
      }, overrides);
      initService.configDetails = config;
      fixture = TestBed.createComponent(LandingPageComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it('resolves the API customPortalURL and keeps portalURL as a compatibility fallback', () => {
      const resolveAppConfig = (InitService as any).resolveAppConfig;

      expect(resolveAppConfig({
        appConfig: {
          portalURL: 'https://mybharat-portal.uat.karmayogibharat.net',
          customPortalURL: 'https://mybharat.gov.in',
        },
      }).customPortalURL).toBe('https://mybharat.gov.in');

      expect(resolveAppConfig({
        appConfig: { portalURL: 'https://legacy.example.com' },
      }).customPortalURL).toBe('https://legacy.example.com');
    });

    it('renders enabled parent items and preserves the legacy hero navigation', () => {
      const config = tenant();
      (config.content as any).loginButton = { text: 'Login', link: 'yuva_register' };
      (config as any).navigation = [{ label: 'Legacy hero item', type: 'scroll', sectionId: 'hero' }];
      Object.assign(config, {
        'custom-header-navbar': customHeader(),
        'custom-navigation': customNavigation(),
      });
      initService.configDetails = config;
      fixture = TestBed.createComponent(LandingPageComponent);
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;

      expect(element.querySelector('.custom-header-nav')).not.toBeNull();
      expect(element.querySelectorAll(
        '.custom-header-nav > .custom-nav-item, .custom-header-nav > .custom-nav-dropdown-wrap'
      )).toHaveLength(3);
      expect(element.querySelector('.landing-page-nav')?.textContent).toContain('Legacy hero item');
    });

    it('provides a hamburger toggle and API-configured logo for the responsive drawer', () => {
      const element = renderCustom();
      const toggle = element.querySelector('.custom-nav-menu-toggle') as HTMLButtonElement;
      const navigation = element.querySelector('#custom-header-navigation') as HTMLElement;
      const drawerLogo = element.querySelector('.custom-nav-drawer-logo') as HTMLImageElement;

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

      const stylesheet = readFileSync(`${__dirname}/landing-page.component.scss`, 'utf8');
      expect(stylesheet).toMatch(/@media \(max-width: 768px\)[\s\S]*?\.custom-nav-menu-toggle\s*{[\s\S]*?display:\s*inline-flex;/);
      expect(stylesheet).toMatch(/\.custom-header-nav\s*{[\s\S]*?position:\s*fixed;[\s\S]*?transform:\s*translateX\(-100%\);[\s\S]*?&\.is-mobile-open\s*{[\s\S]*?transform:\s*translateX\(0\);/);
    });

    it('closes the mobile menu after selecting a navigation destination', () => {
      const element = renderCustom();
      const toggle = element.querySelector('.custom-nav-menu-toggle') as HTMLButtonElement;
      toggle.click();
      fixture.detectChanges();

      (element.querySelector('.custom-header-nav > a') as HTMLElement).click();
      fixture.detectChanges();

      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      expect(element.querySelector('.custom-header-nav')?.classList).not.toContain('is-mobile-open');
    });

    it('closes the drawer from the backdrop and when resizing to desktop', () => {
      const element = renderCustom();
      const toggle = element.querySelector('.custom-nav-menu-toggle') as HTMLButtonElement;
      const backdrop = element.querySelector('.custom-nav-backdrop') as HTMLButtonElement;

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

    it('uses the existing header when custom configuration is absent, disabled, or empty', () => {
      let element = render();
      expect(element.querySelector('.custom-header-nav')).toBeNull();

      element = renderCustom({ 'custom-header-navbar': { active: false } });
      expect(element.querySelector('.custom-header-nav')).toBeNull();

      element = renderCustom({ 'custom-navigation': [] });
      expect(element.querySelector('.custom-header-nav')).toBeNull();

      const config = tenant();
      Object.assign(config, {
        'custom-header-navbar': customHeader(),
        'custom-navigation': [{ label: 'Login', active: true, type: 'login' }],
      });
      initService.configDetails = config;
      fixture = TestBed.createComponent(LandingPageComponent);
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).querySelector('.custom-header-nav')).toBeNull();
    });

    it('renders active dropdown children and closes after selection', () => {
      const element = renderCustom();
      const trigger = element.querySelector('.custom-nav-dropdown-trigger') as HTMLButtonElement;
      trigger.click();
      fixture.detectChanges();

      const children = element.querySelectorAll('.custom-nav-child');
      expect(children).toHaveLength(2);
      expect(element.textContent).not.toContain('Hidden course');
      (children[0] as HTMLElement).click();
      fixture.detectChanges();
      expect(element.querySelector('.custom-nav-dropdown')).toBeNull();
    });

    it('scrolls to configured sections and ignores missing sections gracefully', () => {
      const element = renderCustom();
      const hero = element.querySelector('#hero') as HTMLElement;
      hero.scrollIntoView = jest.fn();
      (element.querySelector('.custom-header-nav > a') as HTMLElement).click();
      expect(hero.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });

      const component = fixture.componentInstance;
      expect(() => component.onCustomNavClick(
        { ...component.customNavItems[0], sectionId: 'missing-section' },
        new MouseEvent('click')
      )).not.toThrow();
    });

    it('uses Angular routing for internal items and safe links for external and login items', () => {
      const navigation = customNavigation();
      navigation.splice(1, 0, { label: 'About', active: true, type: 'internal', url: '/about' } as any);
      const element = renderCustom({ 'custom-navigation': navigation });
      const links = Array.from(element.querySelectorAll('.custom-header-nav > a')) as HTMLAnchorElement[];
      links.find(link => link.textContent?.includes('About'))!.click();
      expect(router.navigateByUrl).toHaveBeenCalledWith('/about');
      expect(links.find(link => link.textContent?.includes('Login'))!.href)
        .toBe('https://mybharat.gov.in/yuva_register');

      (element.querySelector('.custom-nav-dropdown-trigger') as HTMLElement).click();
      fixture.detectChanges();
      const external = Array.from(element.querySelectorAll('.custom-nav-child'))
        .find(link => link.textContent?.includes('My Bharat Volunteers')) as HTMLAnchorElement;
      expect(external.href).toBe('https://mybharat.gov.in/');
      expect(external.target).toBe('_blank');
    });

    it('normalizes slashes when composing the API-driven custom login URL', () => {
      initService.appConfig.customPortalURL = 'https://mybharat.gov.in/';
      const config = tenant();
      (config.content as any).loginButton = { text: 'Login', link: '/yuva_register' };
      Object.assign(config, {
        'custom-header-navbar': customHeader(),
        'custom-navigation': customNavigation(),
      });
      initService.configDetails = config;
      fixture = TestBed.createComponent(LandingPageComponent);
      fixture.detectChanges();

      const links = Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll('.custom-header-nav > a')
      ) as HTMLAnchorElement[];
      expect(links.find(link => link.textContent?.includes('Login'))!.href)
        .toBe('https://mybharat.gov.in/yuva_register');
    });

    it('applies valid API styles and falls back when values are invalid', () => {
      const navigation = customNavigation();
      navigation[0].style = { color: 'ignored', textColor: '#123456', fontSize: '19px', width: 'invalid' } as any;
      const element = renderCustom({ 'custom-navigation': navigation });
      const header = element.querySelector('.custom-header-navbar') as HTMLElement;
      const home = element.querySelector('.custom-header-nav > a') as HTMLElement;

      expect(header.style.getPropertyValue('--custom-nav-height')).toBe('80px');
      expect(header.style.getPropertyValue('--custom-nav-padding-x')).toBe('24px');
      expect(home.style.color).toBe('rgb(18, 52, 86)');
      expect(home.style.fontSize).toBe('19px');
      expect(home.style.width).toBe('');
    });

    it('gives branding header padding priority over legacy custom-navbar padding', () => {
      const config = tenant();
      Object.assign(config.branding, {
        headerPaddingHorizontal: '40px',
        headerPaddingVertical: '14px',
      });
      Object.assign(config, {
        'custom-header-navbar': customHeader(),
        'custom-navigation': customNavigation(),
      });
      initService.configDetails = config;
      fixture = TestBed.createComponent(LandingPageComponent);
      fixture.detectChanges();

      const header = fixture.nativeElement.querySelector('.custom-header-navbar') as HTMLElement;
      expect(header.style.paddingLeft).toBe('40px');
      expect(header.style.paddingTop).toBe('14px');
      expect(header.style.getPropertyValue('--custom-nav-padding-x')).toBe('40px');
      expect(header.style.getPropertyValue('--custom-nav-padding-y')).toBe('14px');
    });

    it('keeps icons sized and centered according to the navigation item font size', () => {
      const stylesheet = readFileSync(`${__dirname}/landing-page.component.scss`, 'utf8');
      const iconRule = stylesheet.match(/\.custom-nav-item\s*>\s*\.custom-nav-icon\s*\{([\s\S]*?)\}/);

      expect(iconRule).not.toBeNull();
      expect(iconRule![1]).toMatch(/font-size:\s*inherit;/);
      expect(iconRule![1]).toMatch(/width:\s*1em;/);
      expect(iconRule![1]).toMatch(/height:\s*1em;/);
      expect(iconRule![1]).toMatch(/align-items:\s*center;/);
      expect(iconRule![1]).toMatch(/justify-content:\s*center;/);
    });

    it('filters invalid URLs and partially configured dropdowns', () => {
      const element = renderCustom({
        'custom-navigation': [
          null,
          { label: 'Inactive', active: false, type: 'scroll', sectionId: 'hero' },
          { label: '  ', active: true, type: 'scroll', sectionId: 'hero' },
          { label: 'Unknown', active: true, type: 'unsupported' },
          { label: 'Missing section', active: true, type: 'scroll' },
          { label: 'Unsafe internal', active: true, type: 'internal', url: 'https://example.com' },
          { label: 'Unsafe', active: true, type: 'external', url: 'javascript:alert(1)' },
          { label: 'Empty menu', active: true, type: 'dropdown', children: [] },
          { label: 'Home', active: true, type: 'scroll', sectionId: 'hero' },
        ] as any,
      });
      expect(element.querySelectorAll('.custom-nav-item')).toHaveLength(1);
      expect(element.textContent).not.toContain('Unsafe');
      expect(element.textContent).not.toContain('Unknown');
    });

    it('supports keyboard opening, Escape, and outside-click closing', () => {
      const element = renderCustom();
      const trigger = element.querySelector('.custom-nav-dropdown-trigger') as HTMLButtonElement;
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      fixture.detectChanges();
      expect(trigger.getAttribute('aria-expanded')).toBe('true');

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fixture.detectChanges();
      expect(element.querySelector('.custom-nav-dropdown')).toBeNull();

      trigger.click();
      fixture.detectChanges();
      document.body.click();
      fixture.detectChanges();
      expect(element.querySelector('.custom-nav-dropdown')).toBeNull();
    });

    it('keeps navigation fallbacks safe for unsupported and incomplete API items', () => {
      renderCustom();
      const component = fixture.componentInstance;
      const preventDefault = jest.fn();

      expect(component.customNavHref({ type: 'external', url: 'https://example.com', children: [], styleMap: {} } as any))
        .toBe('https://example.com');
      expect(component.customNavHref({ type: 'internal', url: '/about', children: [], styleMap: {} } as any))
        .toBe('/about');
      expect(component.customNavHref({ type: 'scroll', sectionId: 'hero', children: [], styleMap: {} } as any))
        .toBe('#hero');
      expect(component.customNavHref({ type: 'dropdown', children: [], styleMap: {} } as any)).toBeNull();

      component.onCustomNavKeydown(
        component.customNavItems[1],
        { key: 'Tab', preventDefault } as any
      );
      expect(preventDefault).not.toHaveBeenCalled();

      (component.tenant!.content as any).loginButton = {};
      const login = component.customNavItems.find(item => item.type === 'login')!;
      expect(component.customNavHref(login)).toBeNull();
      component.onCustomNavClick(login, { preventDefault } as any);
      expect(preventDefault).toHaveBeenCalled();
    });

    it('applies responsive navbar values without changing desktop interaction state', () => {
      const element = renderCustom({
        'custom-header-navbar': {
          ...customHeader(),
          responsive: {
            navigationAlignment: 'left', navigationButtonSpacing: '6px', dropdownWidth: '220px',
            itemWidth: '100%', itemHeight: '44px', itemPadding: '10px',
            paddingHorizontal: '12px', paddingVertical: '8px', height: 'auto', width: '100%', maxWidth: '100%',
          },
        },
      });
      const navigation = element.querySelector('.custom-header-nav') as HTMLElement;
      const header = element.querySelector('.custom-header-navbar') as HTMLElement;

      expect(navigation.style.getPropertyValue('--custom-nav-mobile-align')).toBe('flex-start');
      expect(navigation.style.getPropertyValue('--custom-nav-mobile-gap')).toBe('6px');
      expect(navigation.style.getPropertyValue('--custom-nav-mobile-item-width')).toBe('100%');
      expect(header.style.getPropertyValue('--custom-nav-mobile-padding-x')).toBe('12px');
      expect(header.style.getPropertyValue('--custom-nav-mobile-max-width')).toBe('100%');

      const component = fixture.componentInstance;
      const dropdown = component.customNavItems.find(item => item.type === 'dropdown')!;
      const event = { preventDefault: jest.fn() } as any;
      component.onCustomNavClick(dropdown, event);
      expect(component.openDropdown).toBe(dropdown);
      component.onCustomNavClick(dropdown, event);
      expect(component.openDropdown).toBeNull();
      component.toggleCustomMobileMenu();
      component.openDropdown = dropdown;
      component.toggleCustomMobileMenu();
      expect(component.openDropdown).toBeNull();
    });

    it('preserves drawer and dropdown state for inside events and closes it for outside events', () => {
      const element = renderCustom();
      const component = fixture.componentInstance;
      const dropdown = component.customNavItems.find(item => item.type === 'dropdown')!;
      const inside = element.querySelector('.custom-nav-dropdown-wrap') as HTMLElement;

      component.openDropdown = dropdown;
      component.customMobileMenuOpen = true;
      component.closeDropdownOnOutsideClick({ target: inside } as any);
      expect(component.openDropdown).toBe(dropdown);
      expect(component.customMobileMenuOpen).toBe(true);

      component.closeDropdownOnOutsideClick({ target: document.body } as any);
      expect(component.openDropdown).toBeNull();
      expect(component.customMobileMenuOpen).toBe(false);

      component.customMobileMenuOpen = true;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 600 });
      component.closeMobileMenuOnDesktop();
      expect(component.customMobileMenuOpen).toBe(true);
      component.closeDropdownOnEscape();
      expect(component.customMobileMenuOpen).toBe(false);

      const external = dropdown.children.find(item => item.type === 'external')!;
      const preventDefault = jest.fn();
      component.onCustomNavClick(external, { preventDefault } as any);
      expect(preventDefault).not.toHaveBeenCalled();
    });
  });

  describe('configuration-driven custom hero', () => {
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

    const renderHero = (customHero: any, contentOverrides: Record<string, any> = {}): HTMLElement => {
      const config = tenant();
      Object.assign(config.content, contentOverrides);
      (config as any)['custom-hero-section'] = customHero;
      initService.configDetails = config;
      fixture = TestBed.createComponent(LandingPageComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it('renders only the custom hero when explicitly enabled and applies API styles', () => {
      const element = renderHero(heroConfig());
      const hero = element.querySelector('#hero') as HTMLElement;
      const overlay = element.querySelector('.custom-hero-overlay') as HTMLElement;
      const tagline = element.querySelector('.custom-hero-tagline') as HTMLElement;

      expect(element.querySelectorAll('#hero')).toHaveLength(1);
      expect(hero.classList).toContain('custom-hero');
      expect(hero.classList).not.toContain('blue-gradient');
      expect(hero.style.getPropertyValue('--custom-hero-effective-min-height')).toBe('585px');
      expect(hero.style.getPropertyValue('--custom-hero-padding')).toBe('40px');
      expect(overlay.style.backgroundColor).toBe('rgb(18, 52, 86)');
      expect(overlay.style.opacity).toBe('0.25');
      expect(tagline.style.getPropertyValue('--custom-hero-font-size')).toBe('27px');
      expect(tagline.style.getPropertyValue('--custom-hero-color')).toBe('#ff9900');
      expect(element.textContent).not.toContain('Hidden subheading');
    });

    it('keeps the existing hero for missing, null, and disabled configurations', () => {
      let element = render();
      expect(element.querySelector('#hero')?.classList).toContain('blue-gradient');

      element = renderHero(null);
      expect(element.querySelector('#hero')?.classList).toContain('blue-gradient');

      element = renderHero({ active: false });
      expect(element.querySelector('#hero')?.classList).toContain('blue-gradient');
      expect(element.querySelector('.custom-hero')).toBeNull();
    });

    it('uses independent defaults and can disable the background overlay', () => {
      const element = renderHero({
        active: true,
        styleData: { backgroundOverlay: { active: false } },
        content: { heading: { text: 'Only configured field' } },
      });
      const hero = element.querySelector('.custom-hero') as HTMLElement;
      const heading = element.querySelector('.custom-hero-heading') as HTMLElement;
      const overlay = element.querySelector('.custom-hero-overlay') as HTMLElement;

      expect(hero.style.getPropertyValue('--custom-hero-effective-min-height')).toBe('585px');
      expect(heading.textContent).toContain('Only configured field');
      expect(heading.style.getPropertyValue('--custom-hero-font-size')).toBe('80px');
      expect(overlay.style.display).toBe('none');
    });

    it('preserves intermediate custom-hero font weights from the API', () => {
      const config = heroConfig();
      (config.content.heading.style as any).fontWeight = 550;
      const element = renderHero(config);

      expect((element.querySelector('.custom-hero-heading') as HTMLElement)
        .style.getPropertyValue('--custom-hero-font-weight')).toBe('550');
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
      const hero = element.querySelector('.custom-hero') as HTMLElement;

      expect(hero.style.getPropertyValue('--custom-hero-height')).toBe('400px');
      expect(hero.style.getPropertyValue('--custom-hero-effective-min-height')).toBe('400px');
      expect(hero.style.getPropertyValue('--custom-hero-mobile-width')).toBe('100%');
      expect(hero.style.getPropertyValue('--custom-hero-mobile-height')).toBe('auto');
      expect(hero.style.getPropertyValue('--custom-hero-mobile-effective-min-height')).toBe('auto');

      const stylesheet = readFileSync(`${__dirname}/landing-page.component.scss`, 'utf8');
      expect(stylesheet).toMatch(/\.custom-hero\s*{[\s\S]*?height:\s*auto;[\s\S]*?min-height:\s*var\(--custom-hero-effective-min-height, 585px\);/);
      expect(stylesheet).toMatch(/@media \(max-width: 1023\.98px\)\s*{[\s\S]*?\.custom-hero\s*{[\s\S]*?width:\s*var\(--custom-hero-mobile-width, 95%\);/);
      expect(stylesheet).toMatch(/@media \(max-width: 770px\)\s*{[\s\S]*?\.custom-hero\s*{[\s\S]*?width:\s*100%;[\s\S]*?max-width:\s*100%;/);
      expect(stylesheet).toMatch(/@media \(max-width: 770px\)[\s\S]*?\.custom-hero-layout\s*{[\s\S]*?flex-direction:\s*column;[\s\S]*?align-items:\s*center;/);
      expect(stylesheet).toMatch(/@media \(max-width: 770px\)[\s\S]*?\.custom-hero-copy,[\s\S]*?\.custom-hero-carousel-column\s*{[\s\S]*?flex:\s*0 0 100%;[\s\S]*?width:\s*100%;/);
    });

    it('selects responsive sources, fills missing banner sizes, and navigates with indicators', () => {
      const element = renderHero(heroConfig());
      const pictures = element.querySelectorAll('.custom-hero-slide');
      const secondSources = pictures[1].querySelectorAll('source');
      const indicators = element.querySelectorAll('.custom-hero-indicator');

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
      const hero = element.querySelector('.custom-hero') as HTMLElement;
      const carousel = element.querySelector('.custom-hero-carousel') as HTMLElement;
      const indicators = element.querySelector('.custom-hero-indicators') as HTMLElement;
      const marquee = element.querySelector('.custom-hero-marquee') as HTMLElement;

      expect(hero.style.getPropertyValue('--custom-hero-width')).toBe('80%');
      expect(carousel.style.getPropertyValue('--custom-hero-carousel-image-width')).toBe('70%');
      expect(indicators.style.getPropertyValue('--custom-hero-indicators-width')).toBe('70%');
      expect(marquee.style.getPropertyValue('--custom-hero-marquee-width')).toBe('80%');

      const stylesheet = readFileSync(`${__dirname}/landing-page.component.scss`, 'utf8');
      expect(stylesheet).toMatch(/\.custom-hero\s*{[\s\S]*?margin-right:\s*auto;[\s\S]*?margin-left:\s*auto;/);
      expect(stylesheet).toMatch(/\.custom-hero\.has-registration-card\s*{[\s\S]*?\.custom-hero-layout\s*{[\s\S]*?max-width:\s*100%;/);
      expect(stylesheet).toMatch(/\.custom-hero-carousel-column\s*{[\s\S]*?align-items:\s*center;/);
      expect(stylesheet).toMatch(/\.custom-hero-marquee\s*{[\s\S]*?margin-right:\s*auto;[\s\S]*?margin-left:\s*auto;/);
    });

    it('handles empty and single-slide carousels without redundant indicators', () => {
      let config = heroConfig();
      config.sliderData.sliders = [];
      let element = renderHero(config);
      expect(element.querySelector('.custom-hero-carousel-column')).toBeNull();

      config = heroConfig();
      config.sliderData.sliders = [config.sliderData.sliders[0]];
      element = renderHero(config);
      expect(element.querySelectorAll('.custom-hero-slide')).toHaveLength(1);
      expect(element.querySelector('.custom-hero-indicators')).toBeNull();
    });

    it('renders active marquee items and exposes a pause control', () => {
      const element = renderHero(heroConfig());
      expect(element.querySelectorAll('.custom-hero-marquee-group')[0].textContent).toContain('Explore courses');
      expect(element.querySelectorAll('.custom-hero-marquee-group')[0].textContent).toContain('Build skills');
      expect(element.textContent).not.toContain('Hidden');

      const toggle = element.querySelector('.custom-hero-marquee-toggle') as HTMLButtonElement;
      toggle.click();
      fixture.detectChanges();
      expect(toggle.getAttribute('aria-pressed')).toBe('true');
      expect(element.querySelector('.custom-hero-marquee-track')?.classList).toContain('is-paused');
    });

    it('keeps the pause control visually hidden and adds space before featured courses', () => {
      const element = renderHero(heroConfig(), {
        showcasedCourses: { title: 'Featured Courses', stripWidgetData: { strips: [] } },
      });
      expect(element.querySelector('.custom-hero-marquee-toggle')).not.toBeNull();
      expect(element.querySelector('#showcasedCourses')?.classList).toContain('custom-hero-following-section');

      const stylesheet = readFileSync(`${__dirname}/landing-page.component.scss`, 'utf8');
      expect(stylesheet).toMatch(/\.custom-hero-marquee-toggle\s*{[\s\S]*?width:\s*1px;[\s\S]*?clip-path:\s*inset\(50%\);/);
      expect(stylesheet).toMatch(/#showcasedCourses\.custom-hero-following-section\s*{\s*padding-top:\s*32px;/);
    });

    it('advances autoplay and clears its timer during destruction', () => {
      jest.useFakeTimers();
      const config = heroConfig();
      config.sliderData.styleData = { autoplay: true, autoplayInterval: 1000 } as any;
      renderHero(config);

      expect(fixture.componentInstance.customHeroSlideIndex).toBe(0);
      jest.advanceTimersByTime(1000);
      expect(fixture.componentInstance.customHeroSlideIndex).toBe(1);
      fixture.destroy();
      expect(jest.getTimerCount()).toBe(0);
      jest.useRealTimers();
    });

    it('validates custom hero API values and ignores unsafe fallbacks', () => {
      renderHero(heroConfig());
      const component = fixture.componentInstance as any;

      expect(component.keywordOr('COVER', ['cover', 'contain'], 'contain')).toBe('cover');
      expect(component.keywordOr('invalid', ['cover', 'contain'], 'contain')).toBe('contain');
      expect(component.validNumber('', 1, 10, 5)).toBe(5);
      expect(component.validNumber('7', 1, 10, 5)).toBe(7);
      expect(component.validNumber(20, 1, 10, 5)).toBe(5);
      expect((LandingPageComponent as any).safeImageUrl('javascript:alert(1)')).toBe('');
      expect((LandingPageComponent as any).firstSafeImage(['javascript:bad', null])).toBe('');
      expect((LandingPageComponent as any).validGradient('linear-gradient(red, blue)'))
        .toBe('linear-gradient(red, blue)');
      expect((LandingPageComponent as any).validGradient('url(javascript:bad)')).toBe('');
      expect((LandingPageComponent as any).resolveAlignment('unknown', 'center')).toBe('center');
      expect((LandingPageComponent as any).cleanSectionId('#courses')).toBe('courses');
      expect((LandingPageComponent as any).isSafeInternalUrl('/about')).toBe(true);
      expect((LandingPageComponent as any).isSafeInternalUrl('https://example.com')).toBe(false);
      expect((LandingPageComponent as any).isSafeExternalUrl('https://example.com')).toBe(true);
      expect((LandingPageComponent as any).isSafeExternalUrl('mailto:test@example.com')).toBe(false);
      expect((LandingPageComponent as any).isSafeExternalUrl('not a URL')).toBe(false);

      const activeIndex = component.customHeroSlideIndex;
      component.selectCustomHeroSlide(-1);
      component.selectCustomHeroSlide(component.customHeroSlides.length);
      expect(component.customHeroSlideIndex).toBe(activeIndex);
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

      expect((element.querySelector('.custom-hero') as HTMLElement).style.backgroundImage).toBe('');
      expect(component.customHeroSlides).toHaveLength(1);
      expect(component.customHeroIndicatorsVisible).toBe(false);
      expect(component.customHeroAccentVisible).toEqual({ top: true, bottom: false });
      expect(component.customHeroAccentStyles.top.width).toBe('40px');
      expect(component.customHeroMarqueeItems).toEqual(['Safe item']);
      expect(component.customHeroMarqueeStyle['--custom-hero-marquee-direction']).toBe('reverse');
      expect(component.customHeroMarqueeStyle['background-image']).toBe('linear-gradient(red, blue)');
      expect(component.customHeroMarqueeStyle['background-color']).toBe('#263449');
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

      expect(component.customHeroContent.tagline.active).toBe(false);
      expect(component.customHeroAccentVisible.top).toBe(false);
      expect(component.customHeroSlides).toEqual([]);
      expect(component.customHeroMarqueeItems).toEqual([]);
      expect(component.customHeroStyle['--custom-hero-effective-min-height']).toBe('420px');
      expect(component.customHeroStyle['--custom-hero-mobile-effective-min-height']).toBe('300px');
      expect(component.customHeroStyle['--custom-hero-mobile-direction']).toBe('column');
    });

    it('uses the marquee colour when no valid gradient exists and composes both when it does', () => {
      renderHero({
        active: true,
        marquee: {
          active: true,
          styleData: { backgroundColor: '#ee642f', backgroundGradient: 'not-a-gradient' },
          items: [{ text: 'Fallback' }],
        },
      } as any);
      expect(fixture.componentInstance.customHeroMarqueeStyle['background-color']).toBe('#ee642f');
      expect(fixture.componentInstance.customHeroMarqueeStyle['background-image']).toBe('');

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
      expect(fixture.componentInstance.customHeroMarqueeStyle['background-image'])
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
      const hero = element.querySelector('.custom-hero') as HTMLElement;
      const image = element.querySelector('.custom-hero-configurable-image') as HTMLImageElement;
      const statistic = element.querySelector('.custom-hero-stat-card') as HTMLElement;
      const statisticTitle = statistic.querySelector('.custom-hero-stat-title') as HTMLElement;

      expect(hero.style.backgroundColor).toBe('rgb(255, 255, 255)');
      expect(hero.classList).toContain('has-registration-card');
      expect(element.querySelector('.custom-hero-registration-text')?.textContent).toContain('3 Crore+ Youth Registered');
      expect(image.getAttribute('src')).toBe('/registered-youth.png');
      expect(image.style.width).toBe('180px');
      expect(image.style.height).toBe('52px');
      expect(image.classList).toContain('align-right');
      expect(element.querySelectorAll('.custom-hero-material-icon')).toHaveLength(2);
      expect(element.querySelector('.custom-hero-carousel')?.classList).toContain('shape-custom');
      expect(element.querySelector('.custom-hero-carousel-frame')?.classList).toContain('shape-custom-frame');
      expect(element.querySelector('.custom-hero-carousel-column')?.classList).toContain('has-custom-shape');
      expect(fixture.componentInstance.customHeroIndicatorStyle['--custom-hero-indicator-justify'])
        .toBe('flex-start');
      expect(fixture.componentInstance.customHeroIndicatorStyle['--custom-hero-mobile-indicator-justify'])
        .toBe('flex-end');
      expect(element.querySelectorAll('.custom-hero-decoration')).toHaveLength(2);
      expect(element.querySelectorAll('.custom-hero-stat-card')).toHaveLength(1);
      expect(statisticTitle.style.getPropertyValue('--custom-hero-stat-font-size')).toBe('28px');
      expect(statisticTitle.style.getPropertyValue('--custom-hero-stat-align')).toBe('center');
      expect((element.querySelector('.custom-hero-statistics') as HTMLElement)
        .style.getPropertyValue('--custom-hero-stat-background')).toBe('#fff3e8');

      image.dispatchEvent(new Event('error'));
      expect(image.hidden).toBe(true);

      const stylesheet = readFileSync(`${__dirname}/landing-page.component.scss`, 'utf8');
      expect(stylesheet).toMatch(/\.custom-hero-carousel\.shape-custom\s*{[\s\S]*?height:\s*var\(--custom-hero-carousel-height, 510px\);/);
      expect(stylesheet).toMatch(/\.custom-hero-carousel-frame\.shape-custom-frame[\s\S]*?calc\(var\(--custom-hero-carousel-height, 510px\) \* 0\.86\)/);
      expect(stylesheet).toMatch(/\.custom-hero-carousel\.shape-custom\s*{[\s\S]*?clip-path:\s*inset\(0 round 49% 49% 50% 50% \/ 20% 20% 35% 35%\)/);
      expect(stylesheet).toMatch(/\.custom-hero-carousel-column\.has-custom-shape\s*{[\s\S]*?\.custom-hero-decoration\.upper-left[\s\S]*?left:\s*-46px;/);
      expect(stylesheet).toMatch(/\.custom-hero-indicator\.is-active\s*{[\s\S]*?width:\s*var\(--custom-hero-indicator-height, 8px\);/);
      expect(stylesheet).toMatch(/@media \(max-width: 639\.98px\)\s*{[\s\S]*?\.custom-hero-carousel\.shape-custom\s*{[\s\S]*?100vw - 32px/);
      expect(stylesheet).toMatch(/\.custom-hero-marquee\.is-enhanced-hero-marquee\s*{[\s\S]*?justify-content:\s*flex-start;/);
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
      const hero = element.querySelector('.custom-hero') as HTMLElement;

      expect(hero.style.backgroundColor).toBe('rgb(255, 255, 255)');
      expect(hero.classList).not.toContain('has-registration-card');
      expect(element.querySelector('.custom-hero-registration-card')).toBeNull();
      expect(element.querySelector('.custom-hero-carousel')?.classList).toContain('shape-custom');
      expect(element.querySelector('.custom-hero-decoration')).toBeNull();
      expect(element.querySelector('.custom-hero-statistics')).toBeNull();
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
      const images = element.querySelectorAll('.custom-hero-youth-image') as NodeListOf<HTMLImageElement>;

      expect(images).toHaveLength(2);
      expect(images[0].getAttribute('src')).toBe('/youth-1.jpg');
      expect(images[1].getAttribute('alt')).toBe('Youth two');
      expect(element.querySelector('.custom-hero-youth-badge')?.textContent).toContain('3+');
      expect(element.querySelector('.custom-hero-configurable-image')).toBeNull();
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
      const images = element.querySelectorAll('.custom-hero-youth-image') as NodeListOf<HTMLImageElement>;
      expect(images).toHaveLength(4);
      expect(Array.from(images).map(image => image.getAttribute('src')))
        .toEqual(['/youth-1.jpg', '/youth-2.jpg', '/youth-3.jpg', '/youth-4.jpg']);
      expect(element.querySelector('.custom-hero-youth-badge')?.textContent?.trim()).toBe('3+');
      expect(element.querySelector('.custom-hero-configurable-image')).toBeNull();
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
      expect(element.querySelector('.custom-hero-youth-image')).toBeNull();
      expect(element.querySelector('.custom-hero-youth-badge')).toBeNull();
      expect((element.querySelector('.custom-hero-configurable-image') as HTMLImageElement).src)
        .toContain('/legacy-registration.png');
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
      fixture = TestBed.createComponent(LandingPageComponent);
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

    it('accepts intermediate API font weights using correctly registered Poppins faces', () => {
      const element = renderVolunteerInformation(volunteerInformation({
        titleStyle: { fontFamily: 'Poppins', fontWeight: 550 },
        descriptionStyle: { fontFamily: 'Poppins', fontWeight: 500 },
      }));
      expect((element.querySelector('.volunteer-information__item-title') as HTMLElement).style.fontWeight)
        .toBe('550');
      expect((element.querySelector('.volunteer-information__item-description') as HTMLElement).style.fontWeight)
        .toBe('500');

      const fontStylesheet = readFileSync(`${__dirname}/../../assets/fonts/poppins/stylesheet.css`, 'utf8');
      expect(fontStylesheet).toMatch(/font-family:\s*'Poppins';[\s\S]*?Poppins-Medium\.woff2[\s\S]*?font-weight:\s*500;/);
      expect(fontStylesheet).toMatch(/font-family:\s*'Poppins';[\s\S]*?Poppins-SemiBold\.woff2[\s\S]*?font-weight:\s*600;/);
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
      const stylesheet = readFileSync(`${__dirname}/landing-page.component.scss`, 'utf8');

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

  describe('API-driven custom footer section', () => {
    const customFooter = (overrides: Record<string, any> = {}) => ({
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

    const renderCustomFooter = (section?: any, legacyFooter?: any): HTMLElement => {
      const config = tenant();
      if (section !== undefined) (config as any)['custom-footer-section'] = section;
      if (legacyFooter !== undefined) (config as any).footer = legacyFooter;
      initService.configDetails = config;
      fixture = TestBed.createComponent(LandingPageComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it('renders dynamic logo and text only when explicitly enabled', () => {
      const element = renderCustomFooter(customFooter());
      const logo = element.querySelector('.custom-footer-section__logo') as HTMLImageElement;

      expect(element.querySelector('#custom-footer-section')).not.toBeNull();
      expect(element.querySelector('.custom-footer-section__left-text')?.textContent)
        .toContain('Government of India');
      expect(element.querySelectorAll('.custom-footer-section__item')).toHaveLength(3);
      expect(logo.getAttribute('src')).toBe('/assets/images/india-flag.svg');
      expect(logo.getAttribute('alt')).toBe('Government of India flag');
    });

    it.each([undefined, null, { enabled: false }])(
      'stays hidden for missing, null or disabled configuration', section => {
        const element = renderCustomFooter(section);
        expect(element.querySelector('#custom-footer-section')).toBeNull();
      }
    );

    it('applies only the supported API styles with validated fallbacks', () => {
      let element = renderCustomFooter(customFooter({
        backgroundColor: '#123456', fontSize: '16px',
        logo: { src: '/flag.svg', width: '30px', height: '18px' },
      }));
      let footer = element.querySelector('#custom-footer-section') as HTMLElement;
      let inner = element.querySelector('.custom-footer-section__inner') as HTMLElement;
      let logo = element.querySelector('.custom-footer-section__logo') as HTMLImageElement;

      expect(fixture.componentInstance.customFooterStyle['background-color']).toBe('#123456');
      expect(footer.style.backgroundColor).toBe('rgb(18, 52, 86)');
      expect(inner.style.fontSize).toBe('16px');
      expect(logo.style.width).toBe('30px');
      expect(logo.style.height).toBe('18px');
      fixture.destroy();

      element = renderCustomFooter(customFooter({
        backgroundColor: 'invalid', fontSize: 'invalid',
        logo: { src: 'javascript:bad', width: 'invalid', height: 'invalid' },
        items: [null, '', 'Visible item'],
      }));
      expect(fixture.componentInstance.customFooterStyle['background-color']).toBe('#19006B');
      expect(fixture.componentInstance.customFooterTextStyle['font-size']).toBe('14px');
      expect(fixture.componentInstance.customFooterLogo.style.width).toBe('26px');
      expect(fixture.componentInstance.customFooterLogo.style.height).toBe('14px');
      expect(element.querySelector('.custom-footer-section__logo')).toBeNull();
      expect(element.querySelectorAll('.custom-footer-section__item')).toHaveLength(1);
    });

    it('remains independent from the existing image footer', () => {
      const element = renderCustomFooter(customFooter(), {
        active: true, image: '/legacy-footer.png', alt: 'Existing footer',
      });

      expect(element.querySelector('#custom-footer-section')).not.toBeNull();
      expect(element.querySelector('#footer .footer-image')).not.toBeNull();
    });

    it('keeps the footer content responsive without exposing layout controls in the API', () => {
      const stylesheet = readFileSync(`${__dirname}/landing-page.component.scss`, 'utf8');

      expect(stylesheet).toMatch(/\.custom-footer-section\s*{[\s\S]*?width:\s*100%;[\s\S]*?min-height:\s*36px;/);
      expect(stylesheet).toMatch(/@media \(max-width: 768px\)[\s\S]*?\.custom-footer-section\s*{[\s\S]*?flex-wrap:\s*wrap;/);
      expect(stylesheet).toMatch(/@media \(max-width: 425px\)[\s\S]*?\.custom-footer-section\s*{[\s\S]*?flex-direction:\s*column;/);
    });
  });

  describe('API-driven footer image', () => {
    const renderFooter = (rootFooter?: any, contentFooter?: any): HTMLElement => {
      const config = tenant();
      if (rootFooter !== undefined) (config as any).footer = rootFooter;
      if (contentFooter !== undefined) (config.content as any).footer = contentFooter;
      initService.configDetails = config;
      fixture = TestBed.createComponent(LandingPageComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it('renders the latest footer image supplied at the Form API root', () => {
      const element = renderFooter({
        active: true,
        image: '/assets/footer-updated.png',
        alt: 'Updated footer',
        height: 24,
        fit: 'cover',
        align: 'right',
      });
      const image = element.querySelector('#footer .footer-image') as HTMLImageElement;

      expect(image.getAttribute('src')).toBe('/assets/footer-updated.png');
      expect(image.getAttribute('alt')).toBe('Updated footer');
      expect(image.style.height).toBe('24px');
      expect(image.style.objectFit).toBe('cover');
      expect(image.style.objectPosition).toBe('right center');
    });

    it('prefers the current root footer and keeps the legacy content fallback', () => {
      let element = renderFooter(
        { active: true, image: '/root-footer.png' },
        { active: true, image: '/content-footer.png' }
      );
      expect((element.querySelector('.footer-image') as HTMLImageElement).getAttribute('src'))
        .toBe('/root-footer.png');
      fixture.destroy();

      element = renderFooter(undefined, { active: true, image: '/content-footer.png' });
      expect((element.querySelector('.footer-image') as HTMLImageElement).getAttribute('src'))
        .toBe('/content-footer.png');
    });

    it.each([
      { active: false, image: '/disabled-footer.png' },
      { active: true, image: '' },
    ])('does not render a disabled or empty footer image', footer => {
      const element = renderFooter(footer);
      expect(element.querySelector('#footer')).toBeNull();
    });
  });

  describe('API-driven custom showcased courses', () => {
    const courseStrip = (overrides: Record<string, any> = {}) => ({
      active: true,
      key: 'sportsVolunteerCourses',
      sectionId: 'sports-volunteer-courses',
      title: 'Courses for Sports Volunteerism',
      disableTranslate: true,
      sliderConfig: { showNavs: true, showDots: true, maxWidgets: 12 },
      stripConfig: { cardSubType: 'card-portrait-lib', hideShowAll: false },
      viewMoreUrl: {
        path: '/page/learn',
        queryParams: { playlistId: 'sports-playlist' },
        viewMoreText: 'SEE ALL COURSES',
      },
      request: {
        apiUrl: '/api/playList/v2/read/sports-group/sports-playlist',
        playlistRead: { type: 'ORG_FEATURED_COURSES' },
      },
      ...overrides,
    });

    const renderCustomCourses = (custom: any, showcasedCourses?: any): HTMLElement => {
      const config = tenant();
      Object.assign(config.content, {
        ...(showcasedCourses ? { showcasedCourses } : {}),
        'custom-showcasedCourses': custom,
      });
      initService.configDetails = config;
      fixture = TestBed.createComponent(LandingPageComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it('renders two active strips with independent keys, section IDs, requests and See All contracts', () => {
      const sports = courseStrip();
      const myBharat = courseStrip({
        key: 'myBharatVolunteerCourses',
        sectionId: 'mybharat-volunteer-courses',
        title: 'Courses for MYBharat Volunteers',
        request: {
          apiUrl: '/api/playList/v2/read/mybharat-group/mybharat-playlist',
          playlistRead: { type: 'ORG_FEATURED_COURSES' },
        },
        viewMoreUrl: {
          path: '/page/learn',
          queryParams: { playlistId: 'mybharat-playlist' },
          viewMoreText: 'SEE ALL COURSES',
        },
      });
      const element = renderCustomCourses({ active: true, stripWidgetData: { strips: [sports, myBharat] } });
      const sections = element.querySelectorAll('.custom-showcased-course-strip');
      const widgets = element.querySelectorAll('sb-uic-content-strip-with-tabs') as NodeListOf<any>;

      expect(sections).toHaveLength(2);
      expect(sections[0].id).toBe('sports-volunteer-courses');
      expect(sections[1].id).toBe('mybharat-volunteer-courses');
      expect(sections[0].getAttribute('data-strip-key')).toBe('sportsVolunteerCourses');
      expect(sections[1].getAttribute('data-strip-key')).toBe('myBharatVolunteerCourses');
      expect(widgets[0].widgetData.strips[0].request.apiUrl).toContain('sports-playlist');
      expect(widgets[1].widgetData.strips[0].request.apiUrl).toContain('mybharat-playlist');
      expect(widgets[0].widgetData.strips[0].viewMoreUrl.viewMoreText).toBe('SEE ALL COURSES');
      expect(widgets[0].widgetData).not.toBe(widgets[1].widgetData);
    });

    it('renders only individually active strips', () => {
      const element = renderCustomCourses({
        active: true,
        stripWidgetData: {
          strips: [courseStrip(), courseStrip({
            active: false, key: 'inactiveStrip', sectionId: 'inactive-strip',
          })],
        },
      });

      expect(element.querySelectorAll('.custom-showcased-course-strip')).toHaveLength(1);
      expect(element.querySelector('#inactive-strip')).toBeNull();
    });

    it('applies valid API styles and leaves invalid or missing values to scoped CSS defaults', () => {
      const element = renderCustomCourses({
        active: true,
        stripWidgetData: {
          strips: [courseStrip({
            styleData: {
              height: '430px', width: '90%', backgroundColor: '#f5f7fb', titleColor: '#123456',
              titleFontSize: '26px', titleFontWeight: 800, titleUnderlineColor: '#ff6600',
              titleUnderlineWidth: '50%', descriptionTextColor: '#654321',
            },
          }), courseStrip({
            key: 'defaultStyles', sectionId: 'default-styles',
            styleData: {
              height: 'not-css', titleColor: '', titleFontSize: null, titleUnderlineWidth: 'not-a-width',
            },
          })],
        },
      });
      const sections = element.querySelectorAll('.custom-showcased-course-strip') as NodeListOf<HTMLElement>;

      expect(sections[0].style.getPropertyValue('--custom-course-strip-height')).toBe('430px');
      expect(sections[0].style.getPropertyValue('--custom-course-strip-width')).toBe('90%');
      expect(sections[0].style.getPropertyValue('--custom-course-strip-background')).toBe('#f5f7fb');
      expect(sections[0].style.getPropertyValue('--custom-course-title-size')).toBe('26px');
      expect(sections[0].style.getPropertyValue('--custom-course-title-weight')).toBe('800');
      expect(sections[0].style.getPropertyValue('--custom-course-title-underline-width')).toBe('50%');
      expect(sections[0].style.getPropertyValue('--custom-course-description-color')).toBe('#654321');
      expect(sections[1].style.getPropertyValue('--custom-course-strip-height')).toBe('');
      expect(sections[1].style.getPropertyValue('--custom-course-title-size')).toBe('');
      expect(sections[1].style.getPropertyValue('--custom-course-title-underline-width')).toBe('');
      expect(sections[1].style.getPropertyValue('--custom-course-description-color')).toBe('');

      const stylesheet = readFileSync(`${__dirname}/landing-page.component.scss`, 'utf8');
      expect(stylesheet).toMatch(/width:\s*var\(--custom-course-strip-width, 100%\)/);
      expect(stylesheet).toMatch(/background-color:\s*var\(--custom-course-strip-background, #fff\)/);
      expect(stylesheet).toMatch(/font-size:\s*var\(--custom-course-title-size, 20px\)/);
      expect(stylesheet).toMatch(/background-size:\s*var\(--custom-course-title-underline-width, 100%\) 3px/);
      expect(stylesheet).toMatch(/\.custom-showcased-course-heading-row\s*{[\s\S]*?display:\s*flex;[\s\S]*?align-items:\s*baseline;/);
      expect(stylesheet).toMatch(/\.custom-showcased-course-description\s*{[\s\S]*?color:\s*var\(--custom-course-description-color, #c75a00\);/);
    });

    it('supports titleUnderlineWidth at strip level for Form API schema compatibility', () => {
      const element = renderCustomCourses({
        active: true,
        stripWidgetData: {
          strips: [courseStrip({ titleUnderlineWidth: '40%' })],
        },
      });
      const section = element.querySelector('.custom-showcased-course-strip') as HTMLElement;

      expect(section.style.getPropertyValue('--custom-course-title-underline-width')).toBe('40%');
    });

    it('renders each optional strip description below its heading and omits empty copy', () => {
      const element = renderCustomCourses({
        active: true,
        stripWidgetData: {
          strips: [courseStrip({ description: 'Build practical volunteering skills.' }), courseStrip({
            key: 'withoutDescription', sectionId: 'without-description', description: '   ',
          })],
        },
      });
      const sections = element.querySelectorAll('.custom-showcased-course-strip');

      expect(sections[0].querySelector('.custom-showcased-course-title')?.textContent)
        .toContain('Courses for Sports Volunteerism');
      expect(sections[0].querySelector('.custom-showcased-course-description')?.textContent)
        .toContain('Build practical volunteering skills.');
      expect(sections[1].querySelector('.custom-showcased-course-description')).toBeNull();
      expect(fixture.componentInstance.customShowcasedCourseStrips[0].description)
        .toBe('Build practical volunteering skills.');
    });

    it('preserves card and redirect configuration without mutating the Form API object', () => {
      const custom = { active: true, stripWidgetData: { strips: [courseStrip()] } };
      const original = JSON.parse(JSON.stringify(custom));
      renderCustomCourses(custom);
      const resolved = fixture.componentInstance.customShowcasedCourseStrips[0].widgetData.strips[0];

      expect(custom).toEqual(original);
      expect(resolved.stripConfig.cardSubType).toBe('card-portrait-lib');
      expect(resolved.stripConfig.publicCard.baseUrl).toBe('https://example.com');
      expect(resolved.viewMoreUrl.path).toBe('/page/learn');
      expect(resolved.viewMoreUrl.queryParams).toEqual({ playlistId: 'sports-playlist' });
    });

    it('ignores missing, inactive, empty and invalid custom configurations', () => {
      expect(renderCustomCourses(undefined).querySelector('.custom-showcased-course-strip')).toBeNull();
      fixture.destroy();
      expect(renderCustomCourses({ active: false, stripWidgetData: { strips: [courseStrip()] } })
        .querySelector('.custom-showcased-course-strip')).toBeNull();
      fixture.destroy();
      expect(renderCustomCourses({ active: true, stripWidgetData: { strips: [] } })
        .querySelector('.custom-showcased-course-strip')).toBeNull();
      fixture.destroy();
      expect(renderCustomCourses({
        active: true,
        stripWidgetData: { strips: [courseStrip({ key: '', sectionId: 'invalid id' })] },
      }).querySelector('.custom-showcased-course-strip')).toBeNull();
    });

    it('rejects duplicate keys or section IDs so strip state cannot collide', () => {
      const element = renderCustomCourses({
        active: true,
        stripWidgetData: {
          strips: [courseStrip(), courseStrip({ sectionId: 'another-section' }), courseStrip({
            key: 'anotherKey', sectionId: 'sports-volunteer-courses',
          })],
        },
      });

      expect(element.querySelectorAll('.custom-showcased-course-strip')).toHaveLength(1);
    });

    it('renders legacy showcasedCourses and custom strips independently', () => {
      const legacy = { title: 'Existing showcased courses', stripWidgetData: { strips: [] } };
      const element = renderCustomCourses(
        { active: true, stripWidgetData: { strips: [courseStrip()] } }, legacy
      );

      expect(element.querySelector('#showcasedCourses')).not.toBeNull();
      expect(element.querySelector('#sports-volunteer-courses')).not.toBeNull();
      expect(element.querySelectorAll('sb-uic-content-strip-with-tabs')).toHaveLength(2);
    });

    it('keeps legacy-only tenants unchanged', () => {
      const config = tenant();
      (config.content as any).showcasedCourses = {
        title: 'Existing showcased courses', stripWidgetData: { strips: [] },
      };
      initService.configDetails = config;
      fixture = TestBed.createComponent(LandingPageComponent);
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;

      expect(element.querySelector('#showcasedCourses')).not.toBeNull();
      expect(element.querySelector('.custom-showcased-course-strip')).toBeNull();
    });

    it('hides the existing showcasedCourses section only when its active flag is false', () => {
      const inactive = renderCustomCourses(undefined, {
        active: false,
        title: 'Existing showcased courses',
        stripWidgetData: { strips: [] },
      });
      expect(inactive.querySelector('#showcasedCourses')).toBeNull();

      fixture.destroy();
      const active = renderCustomCourses(undefined, {
        active: true,
        title: 'Existing showcased courses',
        stripWidgetData: { strips: [] },
      });
      expect(active.querySelector('#showcasedCourses')).not.toBeNull();
    });

    it('continues showing existing showcasedCourses when legacy configuration omits active', () => {
      const element = renderCustomCourses(undefined, {
        title: 'Existing showcased courses',
        stripWidgetData: { strips: [] },
      });

      expect(element.querySelector('#showcasedCourses')).not.toBeNull();
    });

    it('shows one complete custom course card per slide at 425px and below', () => {
      const stylesheet = readFileSync(`${__dirname}/landing-page.component.scss`, 'utf8');
      const narrowScreenRule = stylesheet.match(
        /@media \(max-width: 425px\)\s*{([\s\S]*?)\n}\n\n\.footer-section/
      );

      expect(narrowScreenRule).not.toBeNull();
      expect(narrowScreenRule![1]).toMatch(/\.custom-showcased-course-strip\s*{\s*width:\s*100%;/);
      expect(narrowScreenRule![1]).toMatch(/\.custom-showcased-course-strip-content\s*{[\s\S]*?padding-right:\s*0;[\s\S]*?padding-left:\s*0;/);
      expect(narrowScreenRule![1]).toMatch(/\.horizontal-scroll-content\s*>\s*\*\s*{[\s\S]*?flex:\s*0 0 100%;[\s\S]*?min-width:\s*100%;/);
      expect(narrowScreenRule![1]).toMatch(/scroll-snap-align:\s*start;/);
      expect(narrowScreenRule![1]).toMatch(/sb-uic-card-portrait\s*{[\s\S]*?width:\s*min\(245px, 100%\);[\s\S]*?max-width:\s*100%;/);
      expect(narrowScreenRule![1]).toMatch(/\.card-standard-container\s*{[\s\S]*?width:\s*100%;[\s\S]*?max-width:\s*100%;/);
      expect(narrowScreenRule![1]).toMatch(/\.card-img\s*{[\s\S]*?width:\s*100%;[\s\S]*?min-width:\s*0;/);
    });
  });
});
