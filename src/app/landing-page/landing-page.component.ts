import { Component, OnInit, ViewEncapsulation, AfterViewInit, ElementRef, ViewChild, OnDestroy, HostListener } from '@angular/core';
import { TenantService } from '../services/tenant.service';
import {
  ResolvedGalleryDecoration,
  ResolvedCustomHeroSlide,
  ResolvedCustomHeroText,
  ResolvedCustomNavItem,
  ResolvedCustomShowcasedCourseStrip,
  ResolvedNavItem,
  ResolvedTitleAccent,
  TenantConfig,
  TenantFooter,
  TenantGalleryDecoration,
  TenantLoginButton,
  TenantCustomHeaderNavbar,
  TenantCustomHeroAccent,
  TenantCustomHeroImage,
  TenantCustomHeroSection,
  TenantCustomHeroStatistic,
  TenantCustomHeroText,
  TenantCustomFooterSection,
  TenantCustomNavigation,
  TenantCustomNavigationStyle,
  TenantNavigation,
  TenantNavigationType,
  TenantVolunteerInformationTextStyle,
} from '../models/tenant.interface';
import { InitService } from '../services/init.service';
import { ActivatedRoute, Router } from '@angular/router';
import { WsEvents } from '../services/events';
import { EventService } from '../services/event.service';
import { LANGUAGES } from '../constant/app.constant';

@Component({
  selector: 'app-landing-page',
  templateUrl: './landing-page.component.html',
  styleUrls: ['./landing-page.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class LandingPageComponent implements OnInit, AfterViewInit, OnDestroy {
  /** Sections that render an accent image along with their title */
  private static readonly ACCENT_SECTIONS = [
    'photoGallery',
    'trainingPrograms',
    'internationalTraining',
    'partners',
    'showcasedCourses',
  ];
  /** Used when the form configuration does not provide an accent image */
  private static readonly DEFAULT_ACCENT_IMAGE = {
    vertical: '/assets/images/tricolor-border.svg',
    horizontal: '/assets/images/tricolor-border-horizontal.svg',
  };
  /** Used when the form configuration does not describe the gallery decoration */
  private static readonly DEFAULT_GALLERY_DECORATION = {
    patternImage: '/assets/images/gallery-dots.svg',
    circleColor: '#039349',
    circleOpacity: 0.0994,
  };
  private static readonly FOOTER_ALIGN: { [align: string]: string } = {
    left: 'left center',
    center: 'center center',
    right: 'right center',
  };
  private static readonly DEFAULT_ACCENT_LENGTH = 96;
  private static readonly DEFAULT_ACCENT_THICKNESS = 12;
  private static readonly NAV_TYPES: TenantNavigationType[] = ['link', 'scroll', 'copy', 'language'];
  private static readonly CUSTOM_NAV_TYPES = ['scroll', 'internal', 'external', 'dropdown', 'login'];
  private static readonly DEFAULT_COPIED_LABEL = 'Copied!';
  /** How long the 'Copied!' label replaces the nav label */
  private static readonly COPIED_FEEDBACK_MS = 2000;
  private static readonly CUSTOM_HERO_DEFAULTS = {
    background: '#FFFFFF', overlay: '#000000', overlayOpacity: 0.45,
    tagline: 'Learn & Grow', heading: 'Discover Your\nPotential',
    subheading: 'Turn Your Passion Into Action', description: '',
  };

  tenant: TenantConfig | null = null;
  /** Complete header width from branding; null preserves the existing container-balanced layout. */
  headerWidth: string | null = null;
  headerPaddingHorizontal: string | null = null;
  headerPaddingVertical: string | null = null;
  logoHeight: string | null = null;
  logoWidth: string | null = null;
  /** Resolved accent (image + position + rotation) per section, driven by the form configuration */
  titleAccents: { [section: string]: ResolvedTitleAccent } = {};
  /** Footer image from the form configuration, null when disabled or not configured */
  footer: TenantFooter | null = null;
  /** Inline size for the footer image, empty when the config does not set a height */
  footerImageStyle: { [key: string]: string } = {};
  customFooterEnabled = false;
  customFooterStyle: { [key: string]: string } = {};
  customFooterTextStyle: { [key: string]: string } = {};
  customFooterLogo = { src: '', alt: '', style: {} as { [key: string]: string } };
  customFooterLeftText = '';
  customFooterItems: string[] = [];
  /** Dotted pattern and circle behind the photo gallery, driven by the form configuration */
  galleryDecoration!: ResolvedGalleryDecoration;
  /** Login button colours, empty when the form configuration leaves them to the theme */
  loginButtonStyle: { [key: string]: string } = {};
  /** Enabled navigation items from the form configuration, with their behaviour resolved */
  navItems: ResolvedNavItem[] = [];
  customNavbarEnabled = false;
  customNavItems: ResolvedCustomNavItem[] = [];
  customNavbarStyle: { [key: string]: string } = {};
  customNavListStyle: { [key: string]: string } = {};
  customDropdownStyle: { [key: string]: string } = {};
  customMobileMenuOpen = false;
  customHeroEnabled = false;
  customHeroStyle: { [key: string]: string } = {};
  customHeroOverlayStyle: { [key: string]: string } = {};
  customHeroContent: { [key: string]: ResolvedCustomHeroText } = {};
  customHeroAccentStyles: { top: { [key: string]: string }; bottom: { [key: string]: string } } = {
    top: {}, bottom: {},
  };
  customHeroAccentVisible = { top: false, bottom: false };
  customHeroCarouselStyle: { [key: string]: string } = {};
  customHeroIndicatorStyle: { [key: string]: string } = {};
  customHeroSlides: ResolvedCustomHeroSlide[] = [];
  customHeroSlideIndex = 0;
  customHeroIndicatorsVisible = false;
  customHeroShape = 'default';
  customHeroDecorativeImages: { position: string; url: string }[] = [];
  customHeroRegistration: {
    visible: boolean;
    icon: string;
    iconName: string;
    iconAlt: string;
    text: ResolvedCustomHeroText;
    imageUrl: string;
    registrationAlt: string;
    imageStyle: { [key: string]: string };
    imageAlignment: string;
    youthImages: Array<{ url: string; alt: string }>;
    badgeText: string;
  } = {
    visible: false, icon: '', iconName: '', iconAlt: '',
    text: { active: false, text: '', style: {} },
    imageUrl: '', registrationAlt: '', imageStyle: {}, imageAlignment: 'left', youthImages: [], badgeText: '',
  };
  customHeroStatistics: Array<{
    icon: string;
    iconName: string;
    iconAlt: string;
    title: { text: string; style: { [key: string]: string } };
    description: { text: string; style: { [key: string]: string } };
  }> = [];
  customHeroStatisticsStyle: { [key: string]: string } = {};
  customHeroMarqueeItems: string[] = [];
  customHeroMarqueeStyle: { [key: string]: string } = {};
  customHeroMarqueePaused = false;
  customHeroMarqueePauseOnHover = true;
  volunteerInformationEnabled = false;
  volunteerInformationAccentColor = '#2F499F';
  volunteerInformationHeading = '';
  volunteerInformationTitle = { highlight: '', text: '', subText: '' };
  volunteerInformationItems: Array<{ icon: string; title: string; description: string }> = [];
  volunteerInformationTitleStyle: { [key: string]: string } = {};
  volunteerInformationDescriptionStyle: { [key: string]: string } = {};
  volunteerInformationImage = { src: '', style: {} as { [key: string]: string } };
  volunteerInformationImageFrameStyle: { [key: string]: string } = {};
  volunteerInformationStyle: { [key: string]: string } = {};
  customShowcasedCourseStrips: ResolvedCustomShowcasedCourseStrip[] = [];
  private customHeroAutoplay = false;
  private customHeroAutoplayInterval = 5000;
  private customHeroTimer: any;
  openDropdown: ResolvedCustomNavItem | null = null;
  /** Item whose text was just copied, so the template can confirm it */
  copiedNav: ResolvedNavItem | null = null;
  private copiedTimeout: any;
  loading = true;
  private carouselInterval: any;
  private currentIndex = 0;
  currentLanguage: string = 'en';
  languages = LANGUAGES;
  baseURl: string = ''
  customPortalURL: string = '';
  id: string | null = null;

  @ViewChild('carouselTrack', { static: false }) carouselTrack!: ElementRef;

  constructor(
    private tenantService: TenantService,
    private initService: InitService,
    private router: Router,
    private route: ActivatedRoute,
    private eventSvc: EventService
  ) {
    const lang = localStorage.getItem('lang');
    if (lang) this.currentLanguage = lang;
    else this.currentLanguage = 'en';
  }

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id');
    this.tenant = this.initService.configDetails;
    this.headerWidth = this.normalizeLogoDimension(this.tenant?.branding?.headerWidth, 'width');
    this.headerPaddingHorizontal = LandingPageComponent.validStyle(
      'padding-left', this.tenant?.branding?.headerPaddingHorizontal
    );
    if (!this.headerPaddingHorizontal) this.headerPaddingHorizontal = null;
    this.headerPaddingVertical = LandingPageComponent.validStyle(
      'padding-top', this.tenant?.branding?.headerPaddingVertical
    );
    if (!this.headerPaddingVertical) this.headerPaddingVertical = null;
    this.logoHeight = this.normalizeLogoDimension(this.tenant?.branding?.height, 'height');
    this.logoWidth = this.normalizeLogoDimension(this.tenant?.branding?.width, 'width');
    this.normalizeSliderBanners();
    this.baseURl = this.initService.appConfig.portalURL;
    this.customPortalURL = this.initService.appConfig.customPortalURL;
    if(this.tenant && this.tenant.content &&
      this.tenant.content.showcasedCourses &&
      this.tenant.content.showcasedCourses.stripWidgetData && this.tenant.content.showcasedCourses.stripWidgetData.strips &&
      this.tenant.content.showcasedCourses.stripWidgetData.strips.length > 0 &&
      this.tenant.content.showcasedCourses.stripWidgetData.strips[0] &&
      this.tenant.content.showcasedCourses.stripWidgetData.strips[0].stripConfig){
      this.tenant.content.showcasedCourses.stripWidgetData.strips[0].stripConfig = {
        ...this.tenant.content.showcasedCourses.stripWidgetData.strips[0].stripConfig,
        publicCard: {
          baseUrl: this.baseURl
        }
      };
    }
    this.resolveCustomShowcasedCourses();
    this.resolveNavigation();
    this.resolveCustomNavigation();
    this.resolveCustomHero();
    this.resolveVolunteerInformation();
    this.resolveTitleAccents();
    this.resolveGalleryDecoration();
    this.resolveLoginButton();
    this.resolveFooter();
    this.resolveCustomFooter();
    this.loading = false;
    if (this.tenant) {
      this.tenantService.applyTheme(this.tenant.theme);
      this.tenantService.updateTitle(this.tenant.content.title);
      this.tenantService.updateFavicon(this.tenant.branding.favicon);
    }
  }

  private normalizeLogoDimension(value: unknown, property: 'height' | 'width'): string | null {
    if (typeof value !== 'string') return null;

    const normalized = LandingPageComponent.stripCssTerminators(value);
    if (!normalized) return null;

    const style = document.createElement('div').style;
    style.setProperty(property, normalized);
    return style.getPropertyValue(property) ? normalized : null;
  }

  private normalizeSliderBanners(): void {
    const sliders = (this.tenant?.content as any)?.sliderData?.sliders;
    if (!Array.isArray(sliders)) return;

    sliders.forEach((slide: any) => {
      const banners = slide?.banners;
      const fallback = banners?.xl || banners?.l || banners?.m || banners?.s || banners?.xs || banners?.xxl;
      if (!fallback) return;
      ['xs', 's', 'm', 'l', 'xl', 'xxl'].forEach(size => {
        banners[size] = banners[size] || fallback;
      });
    });
  }

  /** Keeps the enabled navigation items and resolves what each of them does on click. */
  private resolveNavigation(): void {
    const navigation: TenantNavigation[] = (this.tenant && this.tenant.navigation) || [];
    this.navItems = navigation
      .filter(nav => nav && LandingPageComponent.isNavEnabled(nav))
      .map(nav => LandingPageComponent.buildNavItem(nav));
  }

  /** The form configuration has used `active`, `enable` and `enabled` for the same flag. */
  private static isNavEnabled(nav: TenantNavigation): boolean {
    return nav.active !== false && nav.enable !== false && nav.enabled !== false;
  }

  private static buildNavItem(nav: TenantNavigation): ResolvedNavItem {
    const url = nav.url || '';
    return {
      label: nav.label || '',
      icon: nav.icon || '',
      type: LandingPageComponent.resolveNavType(nav),
      url,
      newTab: nav.newTab !== false,
      // `url` is the fallback so an item that only carries the url still scrolls;
      // both '#section' and 'section' are accepted
      sectionId: (nav.sectionId || url).replace(/^#/, ''),
      copyText: nav.copyText || nav.label || url,
      copiedLabel: nav.copiedLabel || LandingPageComponent.DEFAULT_COPIED_LABEL,
    };
  }

  /** Older configurations only carry a label and a url, they keep behaving as links. */
  private static resolveNavType(nav: TenantNavigation): TenantNavigationType {
    const type = String(nav.type || '').toLowerCase() as TenantNavigationType;
    if (LandingPageComponent.NAV_TYPES.indexOf(type) > -1) {
      return type;
    }
    return nav.label === 'Language' ? 'language' : 'link';
  }

  /** Scroll and copy items act on the page, links are left to the browser. */
  onNavClick(item: ResolvedNavItem, event: Event): void {
    if (item.type === 'scroll') {
      event.preventDefault();
      LandingPageComponent.scrollToSection(item.sectionId);
    } else if (item.type === 'copy') {
      event.preventDefault();
      this.copyNavText(item);
    } else if (!item.url) {
      // an anchor without a url would reload the page
      event.preventDefault();
    }
  }

  private static scrollToSection(sectionId: string): void {
    const section = sectionId ? document.getElementById(sectionId) : null;
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /** Resolves the optional header navbar without changing the legacy hero navigation. */
  private resolveCustomNavigation(): void {
    const tenant = this.tenant;
    const navbar = tenant?.['custom-header-navbar'];
    const navigation = tenant?.['custom-navigation'];

    this.customNavItems = Array.isArray(navigation)
      ? navigation
        .filter(item => this.isValidCustomNavItem(item))
        .map(item => this.buildCustomNavItem(item))
      : [];
    this.customNavbarEnabled = navbar?.active === true && this.customNavItems.length > 0;

    if (!this.customNavbarEnabled || !navbar) {
      this.customNavbarStyle = {};
      this.customNavListStyle = {};
      this.customDropdownStyle = {};
      return;
    }

    this.customNavbarStyle = this.buildCustomNavbarStyle(navbar);
    this.customNavListStyle = {
      '--custom-nav-align': LandingPageComponent.resolveAlignment(navbar.navigationAlignment),
      '--custom-nav-gap': LandingPageComponent.validStyle('gap', navbar.navigationButtonSpacing),
      '--custom-nav-mobile-align': LandingPageComponent.resolveAlignment(
        navbar.responsive?.navigationAlignment, 'center'
      ),
      '--custom-nav-mobile-gap': LandingPageComponent.validStyle(
        'gap', navbar.responsive?.navigationButtonSpacing
      ),
      '--custom-nav-mobile-item-width': LandingPageComponent.validStyle(
        'width', navbar.responsive?.itemWidth
      ),
      '--custom-nav-mobile-item-height': LandingPageComponent.validStyle(
        'height', navbar.responsive?.itemHeight
      ),
      '--custom-nav-mobile-item-padding': LandingPageComponent.validStyle(
        'padding', navbar.responsive?.itemPadding
      ),
    };
    this.customDropdownStyle = {
      '--custom-nav-dropdown-width': LandingPageComponent.validStyle('width', navbar.dropdownWidth),
      'background-color': LandingPageComponent.validStyle('background-color', navbar.dropdownBackgroundColor),
      gap: LandingPageComponent.validStyle('gap', navbar.dropdownItemSpacing),
      'border-radius': LandingPageComponent.validStyle('border-radius', navbar.dropdownBorderRadius),
      '--custom-nav-mobile-dropdown-width': LandingPageComponent.validStyle(
        'width', navbar.responsive?.dropdownWidth
      ),
    };
  }

  private buildCustomNavbarStyle(navbar: TenantCustomHeaderNavbar): { [key: string]: string } {
    // Shared branding values take priority. Existing custom-navbar values remain
    // the fallback so older form configurations continue to render unchanged.
    const horizontal = this.headerPaddingHorizontal
      ?? LandingPageComponent.validStyle('padding-left', navbar.paddingHorizontal);
    const vertical = this.headerPaddingVertical
      ?? LandingPageComponent.validStyle('padding-top', navbar.paddingVertical);
    return {
      '--custom-nav-height': LandingPageComponent.validStyle('height', navbar.height),
      '--custom-nav-width': LandingPageComponent.validStyle('width', navbar.width),
      '--custom-nav-max-width': LandingPageComponent.validStyle('max-width', navbar.maxWidth),
      'background-color': LandingPageComponent.validStyle('background-color', navbar.backgroundColor),
      '--custom-nav-padding-x': horizontal,
      '--custom-nav-padding-y': vertical,
      'border-radius': LandingPageComponent.validStyle('border-radius', navbar.borderRadius),
      '--custom-nav-mobile-padding-x': LandingPageComponent.validStyle(
        'padding-left', navbar.responsive?.paddingHorizontal
      ),
      '--custom-nav-mobile-padding-y': LandingPageComponent.validStyle(
        'padding-top', navbar.responsive?.paddingVertical
      ),
      '--custom-nav-mobile-height': LandingPageComponent.validStyle(
        'height', navbar.responsive?.height
      ),
      '--custom-nav-mobile-width': LandingPageComponent.validStyle(
        'width', navbar.responsive?.width
      ),
      '--custom-nav-mobile-max-width': LandingPageComponent.validStyle(
        'max-width', navbar.responsive?.maxWidth
      ),
    };
  }

  private isValidCustomNavItem(item: TenantCustomNavigation): boolean {
    if (!item || item.active === false || !String(item.label ?? '').trim()) return false;
    const type = String(item.type ?? '').toLowerCase();
    if (LandingPageComponent.CUSTOM_NAV_TYPES.indexOf(type) < 0) return false;
    if (type === 'dropdown') {
      return Array.isArray(item.children) && item.children.some(child => this.isValidCustomNavItem(child));
    }
    if (type === 'scroll') {
      if (item.sectionId) return !!LandingPageComponent.cleanSectionId(item.sectionId);
      return !!LandingPageComponent.cleanSectionId(item.url);
    }
    if (type === 'internal') return LandingPageComponent.isSafeInternalUrl(item.url);
    if (type === 'external') return LandingPageComponent.isSafeExternalUrl(item.url);
    const loginButton = this.tenant?.content?.loginButton;
    return type === 'login' && !!loginButton?.link;
  }

  private buildCustomNavItem(item: TenantCustomNavigation): ResolvedCustomNavItem {
    const children = Array.isArray(item.children)
      ? item.children.filter(child => this.isValidCustomNavItem(child)).map(child => this.buildCustomNavItem(child))
      : [];
    let sectionId = LandingPageComponent.cleanSectionId(item.sectionId);
    if (!sectionId) sectionId = LandingPageComponent.cleanSectionId(item.url);
    return {
      ...item,
      label: String(item.label).trim(),
      type: String(item.type).toLowerCase() as any,
      sectionId,
      styleMap: LandingPageComponent.buildCustomItemStyle(item.style),
      children,
    };
  }

  private static buildCustomItemStyle(style?: TenantCustomNavigationStyle): { [key: string]: string } {
    const config = style ?? {};
    return {
      'background-color': LandingPageComponent.validStyle('background-color', config.backgroundColor),
      color: LandingPageComponent.validStyle('color', config.textColor),
      'font-size': LandingPageComponent.validStyle('font-size', config.fontSize),
      'font-weight': LandingPageComponent.validStyle('font-weight', config.fontWeight),
      'border-color': LandingPageComponent.validStyle('border-color', config.borderColor),
      'border-width': LandingPageComponent.validStyle('border-width', config.borderWidth),
      'border-radius': LandingPageComponent.validStyle('border-radius', config.borderRadius),
      width: LandingPageComponent.validStyle('width', config.width),
      height: LandingPageComponent.validStyle('height', config.height),
      padding: LandingPageComponent.validStyle('padding', config.padding),
    };
  }

  private static validStyle(property: string, value: unknown): string {
    if ((typeof value !== 'string' && typeof value !== 'number') || String(value).trim() === '') return '';
    // Form values occasionally include a CSS declaration terminator (for example
    // `70px;`). Accept it as data, without allowing additional declarations.
    const normalized = LandingPageComponent.stripCssTerminators(String(value));
    if (!normalized) return '';
    const style = document.createElement('div').style;
    style.setProperty(property, normalized);
    return style.getPropertyValue(property) ? normalized : '';
  }

  /** Removes only contiguous trailing CSS terminators in deterministic linear time. */
  private static stripCssTerminators(value: string): string {
    const trimmed = value.trim();
    let end = trimmed.length;
    while (end > 0 && trimmed[end - 1] === ';') end -= 1;
    return trimmed.slice(0, end).trim();
  }

  /**
   * Gives every custom strip its own widget instance. This is required because
   * the consumption component keeps request/loading state by strip key and
   * resolves the See All label from the first strip in its widget data.
   */
  private resolveCustomShowcasedCourses(): void {
    this.customShowcasedCourseStrips = [];
    const config = this.tenant?.content?.['custom-showcasedCourses'];
    const widgetData = config?.stripWidgetData;
    if (!config || config.active !== true || !widgetData || !Array.isArray(widgetData.strips)) return;

    const usedKeys = new Set<string>();
    const usedSectionIds = new Set<string>();
    widgetData.strips.forEach(strip => {
      if (!strip || strip.active !== true) return;
      const key = String(strip.key ?? '').trim();
      const sectionId = LandingPageComponent.cleanCustomCourseSectionId(strip.sectionId);
      const title = String(strip.title ?? '').trim();
      if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(key) || !sectionId || !title ||
        usedKeys.has(key) || usedSectionIds.has(sectionId)) return;
      usedKeys.add(key);
      usedSectionIds.add(sectionId);

      const styleData = strip.styleData ?? {};
      let titleUnderlineWidth = LandingPageComponent.validStyle('width', styleData.titleUnderlineWidth);
      if (!titleUnderlineWidth) {
        titleUnderlineWidth = LandingPageComponent.validStyle('width', strip.titleUnderlineWidth);
      }
      const resolvedStrip = {
        ...strip,
        key,
        sectionId,
        title,
        stripConfig: {
          ...(strip.stripConfig ?? {}),
          publicCard: {
            ...(strip.stripConfig?.publicCard ?? {}),
            baseUrl: this.baseURl,
          },
        },
      };
      this.customShowcasedCourseStrips.push({
        key,
        sectionId,
        title,
        description: LandingPageComponent.safeText(strip.description),
        style: {
          '--custom-course-strip-height': LandingPageComponent.validStyle('height', styleData.height),
          '--custom-course-strip-width': LandingPageComponent.validStyle('width', styleData.width),
          '--custom-course-strip-background': LandingPageComponent.validStyle('background-color', styleData.backgroundColor),
          '--custom-course-title-color': LandingPageComponent.validStyle('color', styleData.titleColor),
          '--custom-course-title-size': LandingPageComponent.validStyle('font-size', styleData.titleFontSize),
          '--custom-course-title-weight': LandingPageComponent.validStyle('font-weight', styleData.titleFontWeight),
          '--custom-course-title-underline': LandingPageComponent.validStyle('background-color', styleData.titleUnderlineColor),
          '--custom-course-title-underline-width': titleUnderlineWidth,
          '--custom-course-description-color': LandingPageComponent.validStyle('color', styleData.descriptionTextColor),
        },
        widgetData: { ...widgetData, strips: [resolvedStrip] },
      });
    });
  }

  private static cleanCustomCourseSectionId(value: unknown): string {
    if (typeof value !== 'string') return '';
    const sectionId = value.trim().replace(/^#/, '');
    return /^[A-Za-z][A-Za-z0-9_-]*$/.test(sectionId) ? sectionId : '';
  }

  /** Resolves the optional hero once, keeping template expressions small and predictable. */
  private resolveCustomHero(): void {
    this.stopCustomHeroAutoplay();
    const config = this.tenant?.['custom-hero-section'];
    this.customHeroEnabled = config?.active === true;
    if (!this.customHeroEnabled || !config) return;

    const style: any = config.styleData ?? {};
    const responsive: any = style.responsive ?? {};
    const overlay: any = style.backgroundOverlay ?? {};
    const backgroundImage = LandingPageComponent.safeImageUrl(style.backgroundImage);
    const desktopHeight = this.styleOr('height', style.height, 'auto');
    const desktopMinHeight = this.styleOr('min-height', style.minHeight, '585px');
    const mobileHeight = this.styleOr('height', responsive.height, 'auto');
    const mobileMinHeight = this.styleOr('min-height', responsive.minHeight, 'auto');
    this.customHeroStyle = {
      '--custom-hero-width': this.styleOr('width', style.width, '95%'),
      '--custom-hero-height': desktopHeight,
      // A concrete height takes priority over a contradictory minHeight. It is
      // applied as a minimum target so configured content is never clipped.
      '--custom-hero-effective-min-height': desktopHeight === 'auto' ? desktopMinHeight : desktopHeight,
      '--custom-hero-padding': this.styleOr('padding', style.padding, '80px 40px 40px 80px'),
      'background-color': this.styleOr('background-color', style.backgroundColor,
        LandingPageComponent.CUSTOM_HERO_DEFAULTS.background),
      'background-image': backgroundImage ? `url("${backgroundImage.replace(/"/g, '%22')}")` : '',
      'background-size': this.keywordOr(style.backgroundSize, ['auto', 'cover', 'contain'], 'cover'),
      'background-position': this.styleOr('background-position', style.backgroundPosition, 'center'),
      'background-repeat': this.keywordOr(style.backgroundRepeat, ['repeat', 'repeat-x', 'repeat-y', 'no-repeat'], 'no-repeat'),
      '--custom-hero-content-width': this.styleOr('width', style.contentWidth, '45%'),
      '--custom-hero-carousel-width': this.styleOr('width', style.carouselWidth, '50%'),
      '--custom-hero-gap': this.styleOr('gap', style.columnGap, '40px'),
      '--custom-hero-mobile-width': this.styleOr('width', responsive.width, '95%'),
      '--custom-hero-mobile-height': mobileHeight,
      '--custom-hero-mobile-effective-min-height': mobileHeight === 'auto' ? mobileMinHeight : mobileHeight,
      '--custom-hero-mobile-padding': this.styleOr('padding', responsive.padding, '32px 16px'),
      '--custom-hero-mobile-content-width': this.styleOr('width', responsive.contentWidth, '100%'),
      '--custom-hero-mobile-carousel-width': this.styleOr('width', responsive.carouselWidth, '100%'),
      '--custom-hero-mobile-gap': this.styleOr('gap', responsive.columnGap, '24px'),
      '--custom-hero-mobile-direction': responsive.layout === 'row' ? 'row' : 'column',
    };
    this.customHeroOverlayStyle = overlay.active === false ? { display: 'none' } : {
      'background-color': this.styleOr('background-color', overlay.backgroundColor,
        LandingPageComponent.CUSTOM_HERO_DEFAULTS.overlay),
      opacity: String(this.validNumber(overlay.opacity, 0, 1,
        LandingPageComponent.CUSTOM_HERO_DEFAULTS.overlayOpacity)),
    };

    const content = config.content ?? {};
    this.customHeroContent = {
      tagline: this.resolveCustomHeroText(content.tagline, LandingPageComponent.CUSTOM_HERO_DEFAULTS.tagline, {
        fontSize: '28px', textColor: '#F59E0B', fontWeight: 700, lineHeight: '1.3', margin: '0 0 12px 12px',
      }, { fontSize: '20px', margin: '0 0 12px 0' }),
      heading: this.resolveCustomHeroText(content.heading, LandingPageComponent.CUSTOM_HERO_DEFAULTS.heading, {
        fontSize: '80px', textColor: '#FFFFFF', fontWeight: 800, fontStyle: 'italic', lineHeight: '1.05', margin: '0 0 28px 0',
      }, { fontSize: '40px', lineHeight: '1.15' }),
      subheading: this.resolveCustomHeroText(content.subheading, LandingPageComponent.CUSTOM_HERO_DEFAULTS.subheading, {
        fontSize: '30px', textColor: '#FFFFFF', fontWeight: 700, lineHeight: '1.4', margin: '0 0 24px 0',
      }, { fontSize: '22px' }),
      description: this.resolveCustomHeroText(content.description, LandingPageComponent.CUSTOM_HERO_DEFAULTS.description, {
        fontSize: '18px', textColor: '#FFFFFF', fontWeight: 300, lineHeight: '1.6', margin: '0 0 24px 0',
      }, { fontSize: '16px' }),
    };
    this.resolveCustomHeroAccents(content.topAccent, content.bottomAccent);
    this.resolveCustomHeroRegistration(content.registrationCard);
    this.resolveCustomHeroCarousel(config);
    this.resolveCustomHeroStatistics(config.statistics);
    this.resolveCustomHeroMarquee(config);
  }

  /** Resolves the optional vision section once and keeps untrusted API values out of the template. */
  private resolveVolunteerInformation(): void {
    const config = this.tenant?.['volunteer-information'];
    this.volunteerInformationEnabled = config?.enabled === true;
    this.volunteerInformationAccentColor = '#2F499F';
    this.volunteerInformationHeading = '';
    this.volunteerInformationTitle = { highlight: '', text: '', subText: '' };
    this.volunteerInformationItems = [];
    this.volunteerInformationTitleStyle = {};
    this.volunteerInformationDescriptionStyle = {};
    this.volunteerInformationImage = { src: '', style: {} };
    this.volunteerInformationImageFrameStyle = {};
    this.volunteerInformationStyle = {};
    if (!this.volunteerInformationEnabled || !config) return;

    this.volunteerInformationStyle = {
      width: this.styleOr('width', config.width, '95%'),
    };

    this.volunteerInformationAccentColor = this.styleOr('color', config.accentColor, '#2F499F');
    this.volunteerInformationHeading = LandingPageComponent.safeText(config.heading);
    this.volunteerInformationTitle = {
      highlight: LandingPageComponent.safeText(config.title?.highlight),
      text: LandingPageComponent.safeText(config.title?.text),
      subText: LandingPageComponent.safeText(config.title?.subText),
    };
    this.volunteerInformationTitleStyle = this.resolveVolunteerInformationTextStyle(
      config.titleStyle, { fontSize: '20px', color: '#262626', fontWeight: '600' }
    );
    this.volunteerInformationDescriptionStyle = this.resolveVolunteerInformationTextStyle(
      config.descriptionStyle, { fontSize: '16px', color: '#4D4D4D', fontWeight: '400' }
    );
    this.volunteerInformationItems = Array.isArray(config.items) ? config.items
      .filter(item => !!item)
      .map(item => ({
        icon: LandingPageComponent.safeImageUrl(item.icon),
        title: LandingPageComponent.safeText(item.title),
        description: LandingPageComponent.safeText(item.description),
      }))
      .filter(item => !!item.icon || !!item.title || !!item.description) : [];

    const volunteerImageWidth = this.styleOr('width', config.image?.width, '572px');
    this.volunteerInformationImage = {
      src: LandingPageComponent.safeImageUrl(config.image?.src),
      style: {
        width: volunteerImageWidth,
        height: this.styleOr('height', config.image?.height, '338px'),
      },
    };
    this.volunteerInformationImageFrameStyle = { width: volunteerImageWidth };
  }

  private resolveVolunteerInformationTextStyle(config: TenantVolunteerInformationTextStyle | undefined,
    defaults: { fontSize: string; color: string; fontWeight: string }): { [key: string]: string } {
    return {
      'font-family': this.styleOr('font-family', config?.fontFamily, 'inherit'),
      'font-size': this.styleOr('font-size', config?.fontSize, defaults.fontSize),
      color: this.styleOr('color', config?.color, defaults.color),
      'font-weight': this.styleOr('font-weight', config?.fontWeight, defaults.fontWeight),
    };
  }

  private resolveCustomHeroText(config: TenantCustomHeroText | undefined, fallbackText: string,
    defaults: any, responsiveDefaults: any): ResolvedCustomHeroText {
    const desktop: any = config?.style ?? {};
    const mobile: any = config?.responsive ?? {};
    const value = (key: string, property: string, fallback: any) => this.styleOr(property, desktop[key], fallback);
    const text = config?.text != null ? String(config.text).trim() : fallbackText;
    return {
      active: config?.active !== false && !!text,
      text,
      style: {
        '--custom-hero-font-family': value('fontFamily', 'font-family', defaults.fontFamily ?? 'inherit'),
        '--custom-hero-font-size': value('fontSize', 'font-size', defaults.fontSize),
        '--custom-hero-color': value('textColor', 'color', defaults.textColor),
        '--custom-hero-font-weight': value('fontWeight', 'font-weight', defaults.fontWeight ?? 400),
        '--custom-hero-font-style': value('fontStyle', 'font-style', defaults.fontStyle ?? 'normal'),
        '--custom-hero-line-height': value('lineHeight', 'line-height', defaults.lineHeight ?? 'normal'),
        '--custom-hero-letter-spacing': value('letterSpacing', 'letter-spacing', defaults.letterSpacing ?? '0'),
        '--custom-hero-text-align': value('textAlign', 'text-align', defaults.textAlign ?? 'left'),
        '--custom-hero-margin': value('margin', 'margin', defaults.margin ?? '0'),
        '--custom-hero-mobile-font-size': this.styleOr('font-size', mobile.fontSize, responsiveDefaults.fontSize ?? value('fontSize', 'font-size', defaults.fontSize)),
        '--custom-hero-mobile-line-height': this.styleOr('line-height', mobile.lineHeight, responsiveDefaults.lineHeight ?? value('lineHeight', 'line-height', defaults.lineHeight ?? 'normal')),
        '--custom-hero-mobile-margin': this.styleOr('margin', mobile.margin, responsiveDefaults.margin ?? value('margin', 'margin', defaults.margin ?? '0')),
        '--custom-hero-mobile-letter-spacing': this.styleOr('letter-spacing', mobile.letterSpacing, value('letterSpacing', 'letter-spacing', defaults.letterSpacing ?? '0')),
        '--custom-hero-mobile-text-align': this.styleOr('text-align', mobile.textAlign, value('textAlign', 'text-align', defaults.textAlign ?? 'left')),
      },
    };
  }

  private resolveCustomHeroAccents(top?: TenantCustomHeroAccent, bottom?: TenantCustomHeroAccent): void {
    const resolve = (accent: TenantCustomHeroAccent | undefined, fallbackMargin: string) => ({
      width: this.styleOr('width', accent?.width, '32px'),
      height: this.styleOr('height', accent?.height, '3px'),
      'background-color': this.styleOr('background-color', accent?.backgroundColor, '#F59E0B'),
      margin: this.styleOr('margin', accent?.margin, fallbackMargin),
    });
    this.customHeroAccentVisible = { top: top?.active !== false, bottom: bottom?.active !== false };
    this.customHeroAccentStyles = { top: resolve(top, '0 0 28px 12px'), bottom: resolve(bottom, '0 0 0 12px') };
  }

  private resolveCustomHeroRegistration(
    config: NonNullable<TenantCustomHeroSection['content']>['registrationCard'] | undefined
  ): void {
    const image = config?.image;
    const youthConfig = config?.['youth-register-images'];
    const configuredYouthImages = LandingPageComponent.youthRegistrationImageValues(youthConfig?.images);
    const youthImages = youthConfig?.active === false ? [] :
      configuredYouthImages
        .map(item => typeof item === 'string'
          ? { url: LandingPageComponent.safeImageUrl(item), alt: '' }
          : {
            url: LandingPageComponent.safeImageUrl(item?.url),
            alt: LandingPageComponent.safeText(item?.alt),
          })
        .filter(item => !!item.url);
    const imageUrl = youthImages.length || image?.active === false ? '' :
      LandingPageComponent.safeImageUrl(image?.url);
    const icon = LandingPageComponent.safeImageUrl(config?.icon);
    const iconName = LandingPageComponent.safeMaterialIcon(config?.icon);
    const text = this.resolveCustomHeroText(config?.text, '', {
      fontSize: '16px', textColor: '#111111', fontWeight: 700, lineHeight: '1.3', margin: '0',
    }, { fontSize: '14px' });

    this.customHeroRegistration = {
      visible: config?.active !== false && (!!icon || !!iconName || text.active || !!imageUrl || !!youthImages.length),
      icon,
      iconName,
      iconAlt: typeof config?.iconAlt === 'string' ? config.iconAlt : '',
      text,
      imageUrl,
      registrationAlt: typeof image?.alt === 'string' ? image.alt : '',
      imageStyle: this.resolveCustomHeroImageStyle(image),
      imageAlignment: this.keywordOr(image?.alignment, ['left', 'center', 'right'], 'left'),
      youthImages,
      badgeText: youthImages.length ? LandingPageComponent.safeText(
        youthConfig?.text ?? youthConfig?.badgeText
      ) : '',
    };
  }

  /** Supports both the original array contract and Form API's icon-keyed object. */
  private static youthRegistrationImageValues(value: unknown): Array<string | { url?: string; alt?: string }> {
    if (Array.isArray(value)) return value;
    if (!value || typeof value !== 'object') return [];
    return Object.keys(value)
      .sort((left, right) => left.localeCompare(right, undefined, { numeric: true }))
      .map(key => (value as { [key: string]: string | { url?: string; alt?: string } })[key]);
  }

  private resolveCustomHeroImageStyle(image?: TenantCustomHeroImage): { [key: string]: string } {
    return {
      width: this.styleOr('width', image?.width, 'auto'),
      height: this.styleOr('height', image?.height, 'auto'),
    };
  }

  private resolveCustomHeroStatistics(config: TenantCustomHeroSection['statistics']): void {
    const items = config?.active === false || !Array.isArray(config?.items) ? [] : (config?.items ?? []);
    this.customHeroStatistics = items
      .filter((item): item is TenantCustomHeroStatistic => !!item && item.active !== false)
      .map(item => ({
        icon: LandingPageComponent.safeImageUrl(item.icon),
        iconName: LandingPageComponent.safeMaterialIcon(item.icon),
        iconAlt: typeof item.iconAlt === 'string' ? item.iconAlt : '',
        title: this.resolveCustomHeroStatisticText(item.title, true),
        description: this.resolveCustomHeroStatisticText(item.description, false),
      }))
      .filter(item => !!item.icon || !!item.iconName || !!item.title.text || !!item.description.text);
    this.customHeroStatisticsStyle = {
      '--custom-hero-stat-background': this.styleOr('background-color', config?.backgroundColor, '#FFF3E8'),
    };
  }

  private resolveCustomHeroStatisticText(config: TenantCustomHeroStatistic['title'], title: boolean):
    { text: string; style: { [key: string]: string } } {
    const style = config?.style ?? {};
    return {
      text: config?.text != null ? String(config.text).trim() : '',
      style: {
        '--custom-hero-stat-font-size': this.styleOr('font-size', style.fontSize, title ? '26px' : '16px'),
        '--custom-hero-stat-color': this.styleOr('color', style.textColor, title ? '#111111' : '#17143D'),
        '--custom-hero-stat-align': this.keywordOr(style.textAlignment, ['left', 'center', 'right'], 'left'),
        '--custom-hero-stat-weight': this.styleOr('font-weight', style.fontWeight, title ? '700' : '400'),
      },
    };
  }

  private resolveCustomHeroCarousel(config: TenantCustomHeroSection): void {
    const slider = config.sliderData ?? {};
    const style: any = slider.styleData ?? {};
    const mobile: any = style.responsive ?? {};
    const rawSlides = slider.active === false || !Array.isArray(slider.sliders) ? [] : slider.sliders;
    this.customHeroSlides = rawSlides.filter(slide => !!slide && slide?.active !== false).map(slide => {
      const banners = slide.banners ?? {};
      const fallback = LandingPageComponent.firstSafeImage([
        banners.xl, banners.l, banners.m, banners.s, banners.xs, banners.xxl,
      ]);
      if (!fallback) return null;
      return {
        ...slide,
        banners: {
          xs: LandingPageComponent.firstSafeImage([banners.xs, fallback]),
          s: LandingPageComponent.firstSafeImage([banners.s, fallback]),
          xl: LandingPageComponent.firstSafeImage([banners.xl, fallback]),
          xxl: LandingPageComponent.firstSafeImage([banners.xxl, fallback]),
        },
      } as ResolvedCustomHeroSlide;
    }).filter((slide): slide is ResolvedCustomHeroSlide => !!slide);
    this.customHeroSlideIndex = 0;
    this.customHeroShape = this.keywordOr(style.shape,
      ['default', 'rounded', 'square', 'oval', 'custom'], 'custom');
    const decorative = slider.decorativeImages ?? {};
    this.customHeroDecorativeImages = [
      { position: 'upper-left', url: LandingPageComponent.safeImageUrl(decorative.upperLeft) },
      { position: 'upper-right', url: LandingPageComponent.safeImageUrl(decorative.upperRight) },
      { position: 'lower-right', url: LandingPageComponent.safeImageUrl(decorative.lowerRight) },
    ].filter(item => !!item.url);
    this.customHeroCarouselStyle = {
      '--custom-hero-carousel-image-width': this.styleOr('width', style.width, '100%'),
      '--custom-hero-carousel-height': this.styleOr('height', style.customHeight, '510px'),
      '--custom-hero-carousel-radius': this.styleOr('border-radius', style.borderRadius, '28px'),
      '--custom-hero-carousel-margin': [style.marginTop, style.marginRight, style.marginBottom, style.marginLeft]
        .map((part, index) => this.styleOr('margin-' + ['top', 'right', 'bottom', 'left'][index], part, index === 0 ? '20px' : '0px')).join(' '),
      '--custom-hero-object-fit': this.keywordOr(style.objectFit, ['cover', 'contain', 'fill', 'none', 'scale-down'], 'cover'),
      '--custom-hero-object-position': this.styleOr('object-position', style.objectPosition, 'center'),
      '--custom-hero-transition': `${this.validNumber(style.transitionDuration, 0, 60000, 500)}ms`,
      '--custom-hero-mobile-carousel-width': this.styleOr('width', mobile.width, '100%'),
      '--custom-hero-mobile-carousel-height': this.styleOr('height', mobile.customHeight, '360px'),
      '--custom-hero-mobile-radius': this.styleOr('border-radius', mobile.borderRadius, '16px'),
      '--custom-hero-mobile-carousel-margin': [mobile.marginTop, mobile.marginRight, mobile.marginBottom, mobile.marginLeft]
        .map((part, index) => this.styleOr('margin-' + ['top', 'right', 'bottom', 'left'][index], part, index === 0 ? '16px' : '0px')).join(' '),
    };
    const indicators: any = slider.indicators ?? {};
    const indicatorMobile: any = indicators.responsive ?? {};
    this.customHeroIndicatorsVisible = indicators.active !== false && this.customHeroSlides.length > 1;
    this.customHeroIndicatorStyle = {
      '--custom-hero-indicators-width': this.styleOr('width', style.width, '100%'),
      '--custom-hero-indicator-width': this.styleOr('width', indicators.width, '96px'),
      '--custom-hero-indicator-height': this.styleOr('height', indicators.height, '3px'),
      '--custom-hero-indicator-gap': this.styleOr('gap', indicators.gap, '16px'),
      '--custom-hero-indicator-justify': this.resolveFlexAlignment(indicators.alignment),
      '--custom-hero-indicator-radius': this.styleOr('border-radius', indicators.borderRadius, '0px'),
      '--custom-hero-indicator-active': this.styleOr('color', indicators.activeColor, '#3454A4'),
      '--custom-hero-indicator-inactive': this.styleOr('color', indicators.inactiveColor, '#FFFFFF'),
      '--custom-hero-indicator-margin': this.styleOr('margin-top', indicators.marginTop, '32px'),
      '--custom-hero-mobile-indicator-width': this.styleOr('width', indicatorMobile.width, '48px'),
      '--custom-hero-mobile-indicator-height': this.styleOr('height', indicatorMobile.height, '3px'),
      '--custom-hero-mobile-indicator-gap': this.styleOr('gap', indicatorMobile.gap, '10px'),
      '--custom-hero-mobile-indicator-justify': this.resolveFlexAlignment(
        indicatorMobile.alignment ?? indicators.alignment
      ),
      '--custom-hero-mobile-indicator-margin': this.styleOr('margin-top', indicatorMobile.marginTop, '20px'),
      '--custom-hero-mobile-indicators-width': this.styleOr('width', mobile.width, '100%'),
    };
    this.customHeroAutoplay = style.autoplay !== false && this.customHeroSlides.length > 1;
    this.customHeroAutoplayInterval = this.validNumber(style.autoplayInterval, 100, 3600000, 5000);
    this.startCustomHeroAutoplay();
  }

  private resolveCustomHeroMarquee(config: TenantCustomHeroSection): void {
    const marquee = config.marquee ?? {};
    const style: any = marquee.styleData ?? {};
    const mobile: any = style.responsive ?? {};
    this.customHeroMarqueeItems = marquee.active === false || !Array.isArray(marquee.items) ? [] : marquee.items
      .filter(item => item?.active !== false && String(item?.text ?? '').trim())
      .map(item => String(item.text).trim());
    this.customHeroMarqueePauseOnHover = style.pauseOnHover !== false;
    const duration = this.validNumber(style.animationDuration, 1, 3600, 25);
    const separator = style.separator ?? '•';
    this.customHeroMarqueeStyle = {
      '--custom-hero-marquee-width': this.styleOr('width', style.width, '100%'),
      '--custom-hero-marquee-height': this.styleOr('height', style.height, '54px'),
      'background-color': this.styleOr('background-color', style.backgroundColor, '#263449'),
      // A background image composes with the colour fallback. Using the
      // `background` shorthand here allowed either declaration to reset the other.
      'background-image': LandingPageComponent.validGradient(style.backgroundGradient),
      'font-family': this.styleOr('font-family', style.fontFamily, "'Poppins', sans-serif"),
      '--custom-hero-marquee-font-size': this.styleOr('font-size', style.fontSize, '14px'),
      color: this.styleOr('color', style.textColor, '#FFFFFF'),
      'font-weight': this.styleOr('font-weight', style.fontWeight, '700'),
      '--custom-hero-marquee-letter-spacing': this.styleOr('letter-spacing', style.letterSpacing, '3px'),
      'text-transform': this.keywordOr(style.textTransform, ['none', 'capitalize', 'uppercase', 'lowercase'], 'uppercase'),
      '--custom-hero-marquee-separator': `"${String(separator).replace(/"/g, '\\"')}"`,
      '--custom-hero-marquee-spacing': this.styleOr('gap', style.itemSpacing, '12px'),
      '--custom-hero-marquee-duration': `${duration}s`,
      '--custom-hero-marquee-direction': style.direction === 'right' ? 'reverse' : 'normal',
      '--custom-hero-mobile-marquee-width': this.styleOr('width', mobile.width, '100%'),
      '--custom-hero-mobile-marquee-height': this.styleOr('height', mobile.height, '44px'),
      '--custom-hero-mobile-marquee-font-size': this.styleOr('font-size', mobile.fontSize, '12px'),
      '--custom-hero-mobile-marquee-letter-spacing': this.styleOr('letter-spacing', mobile.letterSpacing, '2px'),
      '--custom-hero-mobile-marquee-spacing': this.styleOr('gap', mobile.itemSpacing, '8px'),
    };
  }

  private styleOr(property: string, value: unknown, fallback: any): string {
    const resolved = LandingPageComponent.validStyle(property, value);
    if (resolved) return resolved;
    return LandingPageComponent.validStyle(property, fallback);
  }

  private keywordOr(value: unknown, allowed: string[], fallback: string): string {
    const isPrimitive = typeof value === 'string' || typeof value === 'number';
    const normalized = isPrimitive ? String(value).trim().toLowerCase() : '';
    return allowed.indexOf(normalized) > -1 ? normalized : fallback;
  }

  private resolveFlexAlignment(value: unknown): string {
    const alignment = this.keywordOr(value, ['left', 'center', 'right'], 'center');
    if (alignment === 'left') return 'flex-start';
    if (alignment === 'right') return 'flex-end';
    return 'center';
  }

  private validNumber(value: unknown, min: number, max: number, fallback: number): number {
    if (value === '' || value === null || value === undefined) return fallback;
    const number = Number(value);
    return Number.isFinite(number) && number >= min && number <= max ? number : fallback;
  }

  private static safeImageUrl(value: unknown): string {
    const url = typeof value === 'string' ? value.trim() : '';
    return /^(?:https?:\/\/|\/|\.\/|\.\.\/|assets\/)/i.test(url) ? url : '';
  }

  private static safeText(value: unknown): string {
    return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
  }

  private static safeMaterialIcon(value: unknown): string {
    const icon = typeof value === 'string' ? value.trim().toLowerCase() : '';
    return /^[a-z][a-z0-9_]{1,49}$/.test(icon) ? icon : '';
  }

  private static firstSafeImage(values: unknown[]): string {
    for (const value of values) {
      const safe = LandingPageComponent.safeImageUrl(value);
      if (safe) return safe;
    }
    return '';
  }

  private static validGradient(value: unknown): string {
    const gradient = typeof value === 'string' ? value.trim() : '';
    return /^(?:linear|radial)-gradient\([^;{}]+\)$/i.test(gradient) ? gradient : '';
  }

  selectCustomHeroSlide(index: number): void {
    if (index < 0 || index >= this.customHeroSlides.length) return;
    this.customHeroSlideIndex = index;
    this.startCustomHeroAutoplay();
  }

  onCustomHeroImageError(event: Event): void {
    const image = event.target as HTMLImageElement | null;
    if (!image) return;
    if (image.classList.contains('volunteer-information__image')) {
      // Remove the complete figure so the grid switches to its centered,
      // single-column state instead of retaining an empty image block.
      this.volunteerInformationImage = { src: '', style: {} };
      this.volunteerInformationImageFrameStyle = {};
      return;
    }
    image.hidden = true;
    if (image.parentElement?.classList.contains('custom-hero-decoration')) {
      image.parentElement.hidden = true;
    }
  }

  toggleCustomHeroMarquee(): void {
    this.customHeroMarqueePaused = !this.customHeroMarqueePaused;
  }

  private startCustomHeroAutoplay(): void {
    this.stopCustomHeroAutoplay();
    if (!this.customHeroAutoplay) return;
    this.customHeroTimer = setInterval(() => {
      this.customHeroSlideIndex = (this.customHeroSlideIndex + 1) % this.customHeroSlides.length;
    }, this.customHeroAutoplayInterval);
  }

  private stopCustomHeroAutoplay(): void {
    if (this.customHeroTimer) clearInterval(this.customHeroTimer);
    this.customHeroTimer = null;
  }

  private static resolveAlignment(alignment?: string, fallback: string = 'flex-end'): string {
    return ({ left: 'flex-start', start: 'flex-start', center: 'center', right: 'flex-end', end: 'flex-end' } as any)
      [alignment ?? ''] ?? fallback;
  }

  private static cleanSectionId(value?: string): string {
    return String(value ?? '').trim().replace(/^#/, '');
  }

  private static isSafeInternalUrl(url?: string): boolean {
    const value = String(url ?? '').trim();
    return !!value && !/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(value);
  }

  private static isSafeExternalUrl(url?: string): boolean {
    try {
      const parsed = new URL(String(url ?? '').trim());
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (error) {
      console.warn('Ignoring invalid external navigation URL:', url, error);
      return false;
    }
  }

  customNavHref(item: ResolvedCustomNavItem): string | null {
    if (item.type === 'external') return item.url ?? null;
    if (item.type === 'internal') return item.url ?? null;
    if (item.type === 'scroll') return `#${item.sectionId}`;
    if (item.type === 'login') {
      const link = this.tenant?.content?.loginButton?.link ?? '';
      return link ? `${this.customPortalURL.replace(/\/$/, '')}/${String(link).replace(/^\//, '')}` : null;
    }
    return null;
  }

  toggleCustomMobileMenu(): void {
    this.customMobileMenuOpen = !this.customMobileMenuOpen;
    if (!this.customMobileMenuOpen) this.openDropdown = null;
  }

  closeCustomMobileMenu(): void {
    this.customMobileMenuOpen = false;
    this.openDropdown = null;
  }

  onCustomNavClick(item: ResolvedCustomNavItem, event: Event): void {
    if (item.type === 'dropdown') {
      event.preventDefault();
      this.openDropdown = this.openDropdown === item ? null : item;
      return;
    }
    this.openDropdown = null;
    this.customMobileMenuOpen = false;
    if (item.type === 'scroll') {
      event.preventDefault();
      LandingPageComponent.scrollToSection(item.sectionId ?? '');
    } else if (item.type === 'internal') {
      event.preventDefault();
      this.router.navigateByUrl(item.url ?? '').catch(() => undefined);
    } else if (!this.customNavHref(item)) {
      event.preventDefault();
    }
  }

  onCustomNavKeydown(item: ResolvedCustomNavItem, event: KeyboardEvent): void {
    // Native buttons already translate Enter/Space into click; ArrowDown is an
    // additional menu convention and must be handled explicitly.
    if (item.type === 'dropdown' && event.key === 'ArrowDown') {
      event.preventDefault();
      this.openDropdown = item;
    }
  }

  @HostListener('document:click', ['$event'])
  closeDropdownOnOutsideClick(event: Event): void {
    const target = event.target as Element | null;
    if (this.openDropdown && target?.closest('.custom-nav-dropdown-wrap') === null) {
      this.openDropdown = null;
    }
    if (this.customMobileMenuOpen && target?.closest('.custom-header-navbar') === null) {
      this.customMobileMenuOpen = false;
    }
  }

  @HostListener('document:keydown.escape')
  closeDropdownOnEscape(): void {
    this.closeCustomMobileMenu();
  }

  @HostListener('window:resize')
  closeMobileMenuOnDesktop(): void {
    if (window.innerWidth > 768 && this.customMobileMenuOpen) this.closeCustomMobileMenu();
  }

  private copyNavText(item: ResolvedNavItem): void {
    if (!item.copyText) {
      return;
    }
    LandingPageComponent.writeToClipboard(item.copyText)
      .then(() => {
        this.copiedNav = item;
        clearTimeout(this.copiedTimeout);
        this.copiedTimeout = setTimeout(() => {
          this.copiedNav = null;
        }, LandingPageComponent.COPIED_FEEDBACK_MS);
      })
      .catch(() => {
        // nothing to confirm when the browser refuses the clipboard
      });
  }

  /** The async clipboard api is missing on http origins and older browsers. */
  private static writeToClipboard(text: string): Promise<void> {
    const clipboard = navigator.clipboard;
    if (clipboard && clipboard.writeText) {
      return clipboard.writeText(text);
    }
    return new Promise<void>((resolve, reject) => {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-1000px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (copied) {
        resolve();
      } else {
        reject();
      }
    });
  }

  /**
   * Builds the accent config for every section from the form configuration.
   * Precedence: section level `titleAccent` > content level `titleAccent` > defaults.
   */
  private resolveTitleAccents(): void {
    const content: any = (this.tenant && this.tenant.content) || {};
    LandingPageComponent.ACCENT_SECTIONS.forEach(section => {
      const sectionConfig = content[section];
      this.titleAccents[section] = this.buildTitleAccent(
        content.titleAccent,
        sectionConfig && sectionConfig.titleAccent
      );
    });
  }

  private buildTitleAccent(globalAccent: any, sectionAccent: any): ResolvedTitleAccent {
    const pick = (key: string): any => {
      const configs = [sectionAccent, globalAccent];
      for (const config of configs) {
        const value = config && config[key];
        if (value !== undefined && value !== null && value !== '') {
          return value;
        }
      }
      return undefined;
    };
    const size = (key: string, fallback: number): number => {
      const value = Number(pick(key));
      return value > 0 ? value : fallback;
    };

    const position: 'left' | 'top' = pick('position') === 'top' ? 'top' : 'left';
    const rotate = pick('rotate') === true || pick('rotate') === 'true';
    const length = size('length', LandingPageComponent.DEFAULT_ACCENT_LENGTH);
    const thickness = size('thickness', LandingPageComponent.DEFAULT_ACCENT_THICKNESS);

    // The box runs along the title: tall & thin for 'left', wide & thin for 'top'.
    const barWidth = position === 'top' ? length : thickness;
    const barHeight = position === 'top' ? thickness : length;
    // A rotated image is drawn with its axes swapped, then turned 90deg by css.
    const imageWidth = rotate ? barHeight : barWidth;
    const imageHeight = rotate ? barWidth : barHeight;
    // Rotation flips the orientation, so a top bar needs a vertical source and vice versa.
    const wantsHorizontalImage = (position === 'top') !== rotate;

    return {
      position,
      rotate,
      active: pick('active') !== false,
      image: pick('image') || (wantsHorizontalImage
        ? LandingPageComponent.DEFAULT_ACCENT_IMAGE.horizontal
        : LandingPageComponent.DEFAULT_ACCENT_IMAGE.vertical),
      barStyle: { width: `${barWidth}px`, height: `${barHeight}px` },
      imageStyle: { width: `${imageWidth}px`, height: `${imageHeight}px` },
    };
  }

  /**
   * Login button colours come from the form configuration. They are applied both
   * directly and as custom properties, because the theme paints the button with
   * `!important` declarations that read those properties.
   */
  private resolveLoginButton(): void {
    const content: any = (this.tenant && this.tenant.content) || {};
    const loginButton: TenantLoginButton = content.loginButton || {};
    const style: { [key: string]: string } = {};

    if (loginButton.backgroundColor) {
      style['--login-btn-bg'] = loginButton.backgroundColor;
      style['background-color'] = loginButton.backgroundColor;
    }
    if (loginButton.textColor) {
      style['--login-btn-color'] = loginButton.textColor;
      style.color = loginButton.textColor;
    }
    this.loginButtonStyle = style;
  }

  /** Dotted pattern image and circle colour of the photo gallery come from the form configuration. */
  private resolveGalleryDecoration(): void {
    const content: any = (this.tenant && this.tenant.content) || {};
    const photoGallery: any = content.photoGallery || {};
    const decoration: TenantGalleryDecoration = photoGallery.decoration || {};
    const defaults = LandingPageComponent.DEFAULT_GALLERY_DECORATION;
    const opacity = Number(decoration.circleOpacity);

    this.galleryDecoration = {
      active: decoration.active !== false,
      patternImage: decoration.patternImage !== undefined && decoration.patternImage !== null
        ? decoration.patternImage
        : defaults.patternImage,
      circleStyle: {
        'background-color': decoration.circleColor || defaults.circleColor,
        opacity: `${opacity >= 0 && opacity <= 1 ? opacity : defaults.circleOpacity}`,
      },
    };
  }

  /** Footer is rendered only when enabled in the form configuration and an image is set. */
  private resolveFooter(): void {
    const tenant: any = this.tenant || {};
    const content: any = tenant.content || {};
    // The form stores `footer` at the root of the page configuration; older
    // configurations keep it under `content`.
    const footer: TenantFooter = tenant.footer || content.footer || {};
    this.footer = footer.active !== false && footer.image ? footer : null;
    this.footerImageStyle = this.footer ? LandingPageComponent.buildFooterImageStyle(footer) : {};
  }

  /** Resolves the independent information footer without changing the legacy image footer. */
  private resolveCustomFooter(): void {
    const config: TenantCustomFooterSection | undefined = this.tenant?.['custom-footer-section'];
    this.customFooterEnabled = config?.enabled === true;
    this.customFooterStyle = {};
    this.customFooterTextStyle = {};
    this.customFooterLogo = { src: '', alt: '', style: {} };
    this.customFooterLeftText = '';
    this.customFooterItems = [];
    if (!this.customFooterEnabled || !config) return;

    this.customFooterStyle = {
      'background-color': this.styleOr('background-color', config.backgroundColor, '#19006B'),
    };
    this.customFooterTextStyle = {
      'font-size': this.styleOr('font-size', config.fontSize, '14px'),
    };
    this.customFooterLogo = {
      src: LandingPageComponent.safeImageUrl(config.logo?.src),
      alt: LandingPageComponent.safeText(config.logo?.alt),
      style: {
        width: this.styleOr('width', config.logo?.width, '26px'),
        height: this.styleOr('height', config.logo?.height, '14px'),
      },
    };
    this.customFooterLeftText = LandingPageComponent.safeText(config.leftText);
    this.customFooterItems = Array.isArray(config.items) ? config.items
      .map(item => LandingPageComponent.safeText(item))
      .filter(item => !!item) : [];
  }

  /**
   * A footer without a configured height keeps the image aspect ratio, so a thin
   * strip ends up as tall as the page is wide. `height` caps it, and `fit`/`align`
   * decide how the image sits in that box.
   */
  private static buildFooterImageStyle(footer: TenantFooter): { [key: string]: string } {
    const height = Number(footer.height);
    if (!(height > 0)) {
      return {};
    }
    const align = LandingPageComponent.FOOTER_ALIGN[footer.align || 'center']
      || LandingPageComponent.FOOTER_ALIGN.center;
    return {
      height: `${height}px`,
      'object-fit': footer.fit || 'contain',
      'object-position': align,
    };
  }

  getCountryPercentage(count: string): number {
    // Convert count to number and calculate percentage (assuming max is around 60)
    const numCount = parseInt(count);
    const maxCount = 60; // Based on the highest value in the data
    return Math.min((numCount / maxCount) * 100, 100);
  }

  ngAfterViewInit() {
    this.startCarouselAnimation();
  }

  ngOnDestroy() {
    this.stopCustomHeroAutoplay();
    if (this.carouselInterval) {
      clearInterval(this.carouselInterval);
    }
    if (this.copiedTimeout) {
      clearTimeout(this.copiedTimeout);
    }
  }

  languageChange(event: any) {
    const telemetryURL = this.initService.appConfig.telmetryUrl || ''
    this.currentLanguage = event.target.value;
    let currentURL = window.location.href;
    console.log('currentURL', currentURL)
    this.raiseTemeletyInterat(event.target.value)
   // this.translate.use(this.currentLanguage);
    localStorage.setItem('lang', this.currentLanguage);
   // this.miltilingualService.setlanguageChange(this.currentLanguage);
    let hostName = telemetryURL
    const parsedUrl = new URL(hostName);
    const domain = parsedUrl.hostname;
    let protocol = window.location.protocol
    let url = ''
    url = `${protocol}://${hostName}`
    let path = this.router.url
    console.log(path);
    // console.log(hostName)
    // console.log(protocol)
    if(event.target.value === 'en') {
      url = `${telemetryURL}/#${path}`
     window.location.href = url
    } else if(event.target.value === 'hi') {
      let subdomain = this.addSubdomain('hi', domain)
      console.log('subdomain', subdomain)
      url =  `${protocol}//hi.${domain}/#${path}`
      window.location.href = url
    } else if(event.target.value === 'ta') {
      let subdomain = this.addSubdomain('ta', domain)
      console.log('subdomain', subdomain)
      url = `${protocol}//ta.${domain}/#${path}`
      window.location.href = url
    } else if(event.target.value === 'be') {
      let subdomain = this.addSubdomain('be', domain)
      console.log('subdomain', subdomain)
      url = `${protocol}//be.${domain}/#${path}`
      window.location.href = url
    } else if(event.target.value === 'ka') {
      let subdomain = this.addSubdomain('ka', domain)
      console.log('subdomain', subdomain)
      url = `${protocol}//ka.${domain}/#${path}`
      window.location.href = url
    } else if(event.target.value === 'mr') {
      let subdomain = this.addSubdomain('mr', domain)
      console.log('subdomain', subdomain)
      url = `${protocol}//mr.${domain}/#${path}`
      window.location.href = url
    }
    console.log(url)
  }

  addSubdomain(subdomain: any, domain: any) {
    // Ensure no leading/trailing dots
    subdomain = subdomain.replace(/\.+$/, '');
    domain = domain.replace(/^\.+/, '');

    return `${subdomain}.${domain}`;
  }

  raiseTemeletyInterat(id: string) {
    console.log("id ", id)
    const event: any = {
      eventType: WsEvents.WsEventType.Telemetry,
      eventLogLevel: WsEvents.WsEventLogLevel.Info,
      data: {
        edata: { type: 'click', id: id, subType: 'language-toggle' },
        state: WsEvents.EnumTelemetrySubType.Interact,
        eventSubType: WsEvents.EnumTelemetrySubType.cardContent,
        mode: 'view'
      },
      pageContext: { pageId: '/', module: 'Landing Page' },
      from: '',
      to: 'Telemetry',
    }
    this.eventSvc.dispatchChatbotEvent<WsEvents.IWsEventTelemetryInteract>(event)
  }

  private startCarouselAnimation() {
    if (!this.tenant?.content?.partners?.logos) return;

    const imageWidth = 140; // 100px image + 40px padding
    const originalImages = this.tenant.content.partners.logos.length;

    this.carouselInterval = setInterval(() => {
      this.currentIndex++;
      const translateX = -(this.currentIndex * imageWidth);

      if (this.carouselTrack?.nativeElement) {
        this.carouselTrack.nativeElement.style.transform = `translateX(${translateX}px)`;

        // Reset when we've moved through the original set (but cloned images are now visible)
        if (this.currentIndex >= originalImages) {
          setTimeout(() => {
            if (this.carouselTrack?.nativeElement) {
              this.carouselTrack.nativeElement.style.transition = 'none';
              this.carouselTrack.nativeElement.style.transform = 'translateX(0px)';
              this.currentIndex = 0;

              // Re-enable transition after reset
              setTimeout(() => {
                if (this.carouselTrack?.nativeElement) {
                  this.carouselTrack.nativeElement.style.transition = 'transform 0.8s ease-in-out';
                }
              }, 50);
            }
          }, 800); // Wait for transition to complete
        }
      }
    }, 5000); // Move every 5 seconds
  }
}
