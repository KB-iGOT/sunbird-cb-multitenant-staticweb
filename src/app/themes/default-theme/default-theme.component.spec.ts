import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { CUSTOM_ELEMENTS_SCHEMA, ElementRef } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flushMicrotasks, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { readFileSync } from 'fs';
import { of, Subject, throwError } from 'rxjs';
import { EventService } from '../../services/event.service';
import { InitService } from '../../services/init.service';
import { AppTelemetryService } from '../../services/telemetry.service';
import { TenantService } from '../../services/tenant.service';
import { DefaultThemeComponent } from './default-theme.component';

describe('DefaultThemeComponent', () => {
  let fixture: ComponentFixture<DefaultThemeComponent>;
  let initService: { configDetails: any; appConfig: { portalURL: string; telmetryUrl: string } };
  let tenantService: { applyTheme: jest.Mock; updateTitle: jest.Mock; updateFavicon: jest.Mock };
  let eventService: { dispatchChatbotEvent: jest.Mock };
  let telemetryService: { raiseImpression: jest.Mock };
  let http: { post: jest.Mock };

  const tenant = (statisticsStyle: Record<string, any> = {}): any => ({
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
      appConfig: { portalURL: 'https://example.com', telmetryUrl: 'https://example.com' },
    };
    tenantService = { applyTheme: jest.fn(), updateTitle: jest.fn(), updateFavicon: jest.fn() };
    eventService = { dispatchChatbotEvent: jest.fn() };
    telemetryService = { raiseImpression: jest.fn() };
    http = { post: jest.fn() };

    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule],
      declarations: [DefaultThemeComponent],
      providers: [
        { provide: InitService, useValue: initService },
        { provide: TenantService, useValue: tenantService },
        { provide: Router, useValue: { url: '/' } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: jest.fn() } } } },
        { provide: EventService, useValue: eventService },
        { provide: AppTelemetryService, useValue: telemetryService },
        { provide: HttpClient, useValue: http },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
  });

  afterEach(() => {
    if (fixture) {
      fixture.destroy();
    }
    localStorage.clear();
    jest.restoreAllMocks();
  });

  const render = (statisticsStyle: Record<string, any> = {}): HTMLElement => {
    initService.configDetails = tenant(statisticsStyle);
    fixture = TestBed.createComponent(DefaultThemeComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  /** Runs ngOnInit without rendering the template, for tests of the component logic. */
  const init = (configure: (config: any) => void = () => undefined): DefaultThemeComponent => {
    const config = tenant();
    configure(config);
    initService.configDetails = config;
    fixture = TestBed.createComponent(DefaultThemeComponent);
    const component = fixture.componentInstance;
    component.ngOnInit();
    return component;
  };

  const clickEvent = (): Event => ({ preventDefault: jest.fn() } as unknown as Event);

  describe('statistics', () => {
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

    it('converts a statistic count into a percentage capped at 100', () => {
      const component = init();

      expect(component.getCountryPercentage('30')).toBe(50);
      expect(component.getCountryPercentage('120')).toBe(100);
    });
  });

  describe('initialisation', () => {
    it('applies the tenant theme, title and favicon and raises an impression', () => {
      const component = init();

      expect(component.loading).toBe(false);
      expect(component.baseURl).toBe('https://example.com');
      expect(tenantService.applyTheme).toHaveBeenCalledWith(initService.configDetails.theme);
      expect(tenantService.updateTitle).toHaveBeenCalledWith('Test title');
      expect(tenantService.updateFavicon).toHaveBeenCalledWith('/favicon.ico');
      expect(telemetryService.raiseImpression).toHaveBeenCalledTimes(1);
    });

    it('reads the stored language in the constructor', () => {
      localStorage.setItem('lang', 'hin');
      fixture = TestBed.createComponent(DefaultThemeComponent);

      expect(fixture.componentInstance.currentLanguage).toBe('hin');
    });

    it('defaults to English when no language is stored', () => {
      fixture = TestBed.createComponent(DefaultThemeComponent);

      expect(fixture.componentInstance.currentLanguage).toBe('en');
    });

    it('adds the portal url to the first showcased courses strip', () => {
      const component = init(config => {
        config.content.showcasedCourses = {
          stripWidgetData: { strips: [{ stripConfig: { cardSize: 'm' } }] },
        };
      });

      expect((component.tenant as any).content.showcasedCourses.stripWidgetData.strips[0].stripConfig).toEqual({
        cardSize: 'm',
        publicCard: { baseUrl: 'https://example.com' },
      });
    });

    it('fills missing slider banner sizes from the largest available banner', () => {
      const component = init(config => {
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

  describe('logo', () => {
    it('applies normalized logo dimensions from branding', () => {
      const config = tenant();
      Object.assign(config.branding, { height: '50px;', width: '200px;' });
      initService.configDetails = config;
      fixture = TestBed.createComponent(DefaultThemeComponent);
      fixture.detectChanges();

      const logo = fixture.nativeElement.querySelector('.default-theme-logo') as HTMLElement;
      expect(logo.style.height).toBe('50px');
      expect(logo.style.width).toBe('200px');
    });

    it('falls back independently for missing or invalid logo dimensions', () => {
      const config = tenant();
      Object.assign(config.branding, { height: 'invalid', width: '200px' });
      initService.configDetails = config;
      fixture = TestBed.createComponent(DefaultThemeComponent);
      fixture.detectChanges();

      const logo = fixture.nativeElement.querySelector('.default-theme-logo') as HTMLElement;
      expect(logo.style.height).toBe('');
      expect(logo.classList).toContain('h-12');
      expect(logo.style.width).toBe('200px');
      expect(logo.classList).toContain('w-auto');
    });

    it('ignores logo dimensions that are not strings or are empty', () => {
      const component = init(config => {
        Object.assign(config.branding, { height: 50, width: ' ; ' });
      });

      expect(component.logoHeight).toBeNull();
      expect(component.logoWidth).toBeNull();
    });
  });

  describe('Jago chatbot', () => {
    const renderWithChatbot = (jagochatbot?: Record<string, any>): HTMLElement => {
      const config: any = tenant();
      if (jagochatbot) {
        config.jagochatbot = jagochatbot;
      }
      initService.configDetails = config;
      fixture = TestBed.createComponent(DefaultThemeComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it('shows the Jago chatbot when the form configuration enables it', () => {
      expect(renderWithChatbot({ enabled: 'true' }).querySelector('app-chatbot')).not.toBeNull();
    });

    it.each([
      ['the jagochatbot block is missing', undefined],
      ['enabled is "false"', { enabled: 'false' }],
      ['enabled is false', { enabled: false }],
      ['enabled is not set', { apiUrl: 'https://chat.example.com' }],
    ])('keeps the Jago chatbot hidden when %s', (_case, jagochatbot) => {
      expect(renderWithChatbot(jagochatbot).querySelector('app-chatbot')).toBeNull();
    });
  });

  describe('photo gallery', () => {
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
      const stylesheet = readFileSync(`${__dirname}/default-theme.component.scss`, 'utf8');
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

    it('uses the default gallery decoration when none is configured', () => {
      const component = init();

      expect(component.galleryDecoration).toEqual({
        active: true,
        patternImage: '/assets/images/gallery-dots.svg',
        circleStyle: { 'background-color': '#039349', opacity: '0.0994' },
      });
    });

    it('applies the gallery decoration from the form configuration', () => {
      const component = init(config => {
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

    it.each([[1.5], [-0.1], ['abc']])('falls back to the default circle opacity for %p', circleOpacity => {
      const component = init(config => {
        config.content.photoGallery = { decoration: { circleOpacity } };
      });

      expect(component.galleryDecoration.circleStyle.opacity).toBe('0.0994');
    });
  });

  describe('title accents', () => {
    const sections = ['photoGallery', 'trainingPrograms', 'internationalTraining', 'partners', 'showcasedCourses'];

    it('uses the default vertical accent on the left for every section', () => {
      const component = init();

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
      const component = init(config => {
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
      const component = init(config => {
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
      const component = init(config => {
        config.content.titleAccent = { image: '/global.svg' };
        config.content.partners = {
          titleAccent: { position: 'diagonal', length: -5, thickness: 'abc', image: '' },
        };
      });

      expect(component.titleAccents.partners).toEqual(expect.objectContaining({
        position: 'left',
        image: '/global.svg',
        barStyle: { width: '12px', height: '96px' },
      }));
    });

    it('can be switched off per section', () => {
      const component = init(config => {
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
      const component = init(config => {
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
      const component = init(config => {
        config.footer = { height: 80 };
      });

      expect(component.footer).toBeNull();
      expect(component.footerImageStyle).toEqual({});
    });

    it('is hidden when it is not active', () => {
      const component = init(config => {
        config.footer = { active: false, image: '/footer.png' };
      });

      expect(component.footer).toBeNull();
    });

    it('prefers the root footer over the content footer and applies its sizing', () => {
      const component = init(config => {
        config.footer = { image: '/root.png', height: '80', fit: 'cover', align: 'left' };
        config.content.footer = { image: '/content.png' };
      });

      expect(component.footer?.image).toBe('/root.png');
      expect(component.footerImageStyle).toEqual({
        height: '80px',
        'object-fit': 'cover',
        'object-position': 'left center',
      });
    });

    it('falls back to the content footer for older configurations', () => {
      const component = init(config => {
        config.content.footer = { image: '/content.png' };
      });

      expect(component.footer?.image).toBe('/content.png');
      expect(component.footerImageStyle).toEqual({});
    });

    it('centres and contains the image when fit and align are missing or unknown', () => {
      const component = init(config => {
        config.footer = { image: '/footer.png', height: 60, align: 'diagonal' };
      });

      expect(component.footerImageStyle).toEqual({
        height: '60px',
        'object-fit': 'contain',
        'object-position': 'center center',
      });
    });
  });

  describe('navigation', () => {
    const navigation = [
      { label: 'Home', url: 'https://example.com' },
      { label: 'About', type: 'SCROLL', url: '#about' },
      { label: 'Email', type: 'copy', copyText: 'help@example.com', copiedLabel: 'Done' },
      { label: 'Language' },
      { label: 'Other', type: 'unknown', url: '/other', newTab: false },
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

      expect(items.map(item => item.label)).toEqual(['Home', 'About', 'Email', 'Language', 'Other']);
      expect(items.map(item => item.type)).toEqual(['link', 'scroll', 'copy', 'language', 'link']);
    });

    it('fills in defaults for missing fields', () => {
      const [home, about, email, language, other] = initWithNavigation().navItems;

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
    });

    it('handles a missing navigation list', () => {
      const component = init(config => {
        delete config.navigation;
      });

      expect(component.navItems).toEqual([]);
    });

    it('scrolls to the configured section', () => {
      const [, about] = initWithNavigation().navItems;
      const section = document.createElement('section');
      section.id = 'about';
      section.scrollIntoView = jest.fn();
      document.body.appendChild(section);
      const event = clickEvent();

      fixture.componentInstance.onNavClick(about, event);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(section.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
      section.remove();
    });

    it('does nothing when the scroll target does not exist', () => {
      const component = initWithNavigation();
      const event = clickEvent();

      expect(() => component.onNavClick({ ...component.navItems[1], sectionId: 'missing' }, event)).not.toThrow();
      expect(event.preventDefault).toHaveBeenCalled();
    });

    it('lets the browser follow links with a url', () => {
      const component = initWithNavigation();
      const event = clickEvent();

      component.onNavClick(component.navItems[0], event);

      expect(event.preventDefault).not.toHaveBeenCalled();
    });

    it('prevents navigation for links without a url', () => {
      const component = initWithNavigation();
      const event = clickEvent();

      component.onNavClick(component.navItems[3], event);

      expect(event.preventDefault).toHaveBeenCalled();
    });

    describe('copy', () => {
      afterEach(() => {
        delete (navigator as any).clipboard;
        delete (document as any).execCommand;
      });

      const mockClipboard = (writeText: jest.Mock) => {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      };

      it('copies the text and shows the copied label for two seconds', fakeAsync(() => {
        const writeText = jest.fn().mockResolvedValue(undefined);
        mockClipboard(writeText);
        const component = initWithNavigation();
        const email = component.navItems[2];
        const event = clickEvent();

        component.onNavClick(email, event);
        flushMicrotasks();

        expect(event.preventDefault).toHaveBeenCalled();
        expect(writeText).toHaveBeenCalledWith('help@example.com');
        expect(component.copiedNav).toBe(email);

        tick(1999);
        expect(component.copiedNav).toBe(email);
        tick(1);
        expect(component.copiedNav).toBeNull();
      }));

      it('falls back to execCommand when the clipboard api is missing', fakeAsync(() => {
        const execCommand = jest.fn().mockReturnValue(true);
        (document as any).execCommand = execCommand;
        const component = initWithNavigation();

        component.onNavClick(component.navItems[2], clickEvent());
        flushMicrotasks();

        expect(execCommand).toHaveBeenCalledWith('copy');
        expect(document.querySelector('textarea')).toBeNull();
        expect(component.copiedNav).toBe(component.navItems[2]);
        tick(2000);
      }));

      it('does not confirm the copy when the browser refuses it', fakeAsync(() => {
        (document as any).execCommand = jest.fn().mockReturnValue(false);
        const component = initWithNavigation();

        component.onNavClick(component.navItems[2], clickEvent());
        flushMicrotasks();

        expect(component.copiedNav).toBeNull();
      }));

      it('does nothing when there is no text to copy', fakeAsync(() => {
        const writeText = jest.fn().mockResolvedValue(undefined);
        mockClipboard(writeText);
        const component = initWithNavigation();

        component.onNavClick({ ...component.navItems[2], copyText: '' }, clickEvent());
        flushMicrotasks();

        expect(writeText).not.toHaveBeenCalled();
        expect(component.copiedNav).toBeNull();
      }));
    });
  });

  describe('language switch', () => {
    it('stores the language and raises a telemetry interact event', () => {
      const component = init();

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

    it('builds a subdomain without stray dots', () => {
      const component = init();

      expect(component.addSubdomain('hi.', '.example.com')).toBe('hi.example.com');
    });
  });

  describe('partners carousel', () => {
    it('does not start without partner logos', () => {
      const component = init();

      component.ngAfterViewInit();

      expect((component as any).carouselInterval).toBeUndefined();
    });

    it('moves every five seconds and resets after the original logos', fakeAsync(() => {
      const component = init();
      (component.tenant as any).content.partners = { logos: [{}, {}] };
      const track = document.createElement('div');
      component.carouselTrack = new ElementRef(track);

      (component as any).startCarouselAnimation();

      tick(5000);
      expect(track.style.transform).toBe('translateX(-140px)');

      tick(5000);
      expect(track.style.transform).toBe('translateX(-280px)');

      tick(800);
      expect(track.style.transition).toBe('none');
      expect(track.style.transform).toBe('translateX(0px)');

      tick(50);
      expect(track.style.transition).toBe('transform 0.8s ease-in-out');

      component.ngOnDestroy();
    }));
  });

  describe('destroy', () => {
    it('clears the carousel interval and the copied label timeout', () => {
      const component = init();
      const clearIntervalSpy = jest.spyOn(global, 'clearInterval');
      const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');
      (component as any).carouselInterval = 123;
      (component as any).copiedTimeout = 456;

      component.ngOnDestroy();

      expect(clearIntervalSpy).toHaveBeenCalledWith(123);
      expect(clearTimeoutSpy).toHaveBeenCalledWith(456);
    });
  });

  describe('page translation', () => {
    let component: DefaultThemeComponent;
    let container: HTMLElement;

    beforeEach(() => {
      // jsdom has no layout, so every element would otherwise look invisible
      jest.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
      component = init();
      // translate only the nodes of this test, not the rendered component
      document.body.innerHTML = '';
      container = document.createElement('div');
      container.innerHTML = `
        <p id="greeting">  Hello  </p>
        <p id="farewell">Goodbye</p>
        <a id="link">Link text</a>
        <script>var code = 1;</script>
        <span id="skipped" data-no-translate>Brand</span>
        <span id="hidden" style="display: none">Hidden</span>
      `;
      document.body.appendChild(container);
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

    it('skips links, scripts, excluded and hidden elements', async () => {
      await component.onLanguageChange('hin');

      expect(text('link')).toBe('Link text');
      expect(text('skipped')).toBe('Brand');
      expect(text('hidden')).toBe('Hidden');
      expect(http.post).toHaveBeenCalledTimes(2);
    });

    it('restores the original English text', async () => {
      await component.onLanguageChange('hin');
      await component.onLanguageChange('eng');

      expect(text('greeting')).toBe('  Hello  ');
      expect(text('farewell')).toBe('Goodbye');
      expect(component.isTranslating).toBe(false);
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
      expect(console.error).toHaveBeenCalledTimes(2);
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