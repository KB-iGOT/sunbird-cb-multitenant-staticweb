import { Component, OnInit, ViewEncapsulation, AfterViewInit, ElementRef, ViewChild, OnDestroy, SkipSelf } from '@angular/core';
import { WidgetContentLibService } from '@sunbird-cb/consumption';
import { TenantService } from '../../services/tenant.service';
import {
  ResolvedGalleryDecoration,
  ResolvedNavItem,
  ResolvedTitleAccent,
  TenantConfig,
  TenantFooter,
  TenantGalleryDecoration,
  TenantLoginButton,
  TenantNavigation,
  TenantNavigationType,
} from '../../models/tenant.interface';
import { InitService } from '../../services/init.service';
import { ActivatedRoute, Router } from '@angular/router';
import { WsEvents } from '../../services/events';
import { EventService } from '../../services/event.service';
import { AppTelemetryService } from '../../services/telemetry.service';
import { LANGUAGES } from '../../constant/app.constant';
import { resolveJagoChatbot } from '../../chatbot/chatbot.config';
import { HttpClient } from '@angular/common/http';
import { timeout } from 'rxjs/operators';
import { resolvePortalUrl } from '../../components/shared/page-link.directive';

/** Opens showcased courses on `showcasedCourses.courseRedirectUrl`; without a valid url the library's own redirection applies. */
export function withCourseRedirect(shared: WidgetContentLibService, initService: InitService): WidgetContentLibService {
  const scoped: WidgetContentLibService = Object.create(shared);
  scoped.getResourseLink = (content, ...args) => {
    const path = String(initService.configDetails?.content?.showcasedCourses?.courseRedirectUrl ?? '').trim()
      .replace(/\{identifier\}/g, match => content?.identifier ? encodeURIComponent(content.identifier) : match);
    const url = resolvePortalUrl(path, initService.appConfig?.portalURL);
    if (!/^https?:\/\/[^\s{}]+$/i.test(url)) {
      return shared.getResourseLink(content, ...args);
    }
    window.open(url, '_blank', 'noopener');
    // without `publicCard` the library does not open its default url as well
    return shared.getResourseLink({ ...content, publicCard: undefined }, ...args);
  };
  return scoped;
}

@Component({
  selector: 'app-default-theme',
  templateUrl: './default-theme.component.html',
  styleUrls: ['./default-theme.component.scss'],
  encapsulation: ViewEncapsulation.None,
  providers: [{
    provide: WidgetContentLibService,
    useFactory: withCourseRedirect,
    deps: [[new SkipSelf(), WidgetContentLibService], InitService],
  }],
})
export class DefaultThemeComponent implements OnInit, AfterViewInit, OnDestroy {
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
  private static readonly NAV_TYPES: TenantNavigationType[] = ['link', 'scroll', 'copy', 'language', 'adikarmayogiLanguage'];
  private static readonly DEFAULT_COPIED_LABEL = 'Copied!';
  /** How long the 'Copied!' label replaces the nav label */
  private static readonly COPIED_FEEDBACK_MS = 2000;

  tenant: TenantConfig | null = null;
  logoHeight: string | null = null;
  logoWidth: string | null = null;
  /** Resolved accent (image + position + rotation) per section, driven by the form configuration */
  titleAccents: { [section: string]: ResolvedTitleAccent } = {};
  /** Footer image from the form configuration, null when disabled or not configured */
  footer: TenantFooter | null = null;
  /** Inline size for the footer image, empty when the config does not set a height */
  footerImageStyle: { [key: string]: string } = {};
  /** Dotted pattern and circle behind the photo gallery, driven by the form configuration */
  galleryDecoration!: ResolvedGalleryDecoration;
  /** Login button colours, empty when the form configuration leaves them to the theme */
  loginButtonStyle: { [key: string]: string } = {};
  /** Enabled navigation items from the form configuration, with their behaviour resolved */
  navItems: ResolvedNavItem[] = [];
  /** Item whose text was just copied, so the template can confirm it */
  copiedNav: ResolvedNavItem | null = null;
  private copiedTimeout: any;
  /** Jago chatbot is rendered only when `jagochatbot.enabled` is true in the form configuration */
  showChatbot = false;
  loading = true;
  private carouselInterval: any;
  private currentIndex = 0;
  currentLanguage: string = 'en';
  languages = LANGUAGES;
  baseURl: string = ''
  id: string | null = null;
  translationApiUrl =
  'https://adivaani.tribal.gov.in/api/translation/translate';

  sourceLanguage = 'eng';

  translationLanguages = [
    { name: 'English', code: 'eng' },
    { name: 'Hindi', code: 'hin' },
    { name: 'Santali', code: 'sat' },
    { name: 'Gondi', code: 'gnd' },
    { name: 'Mundari', code: 'mun' },
    { name: 'Bhili', code: 'bhili' },
    { name: 'Bettakuruba', code: 'bettakuruba' },
    { name: 'Garo', code: 'garo' },
    { name: 'Kokborok', code: 'kokborok' },
    { name: 'Koya', code: 'koya' },
    { name: 'Kui', code: 'kui' }
  ];

  isTranslating = false;

  // Elements that should not be translated
private readonly EXCLUDED_TAGS: string[] = [
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'CODE',
  'PRE',
  'TEXTAREA',
  'INPUT',
  'SELECT',
  'OPTION',
  'SVG',
  'CANVAS',
  'A',
  'MAT-ICON'
];

  private readonly translationCache = new Map<string, string>();
  private readonly originalTextMap = new Map<Text, string>();
  private translationVersion = 0;

  private readonly excludedTags = [
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE',
    'TEXTAREA', 'INPUT', 'SELECT', 'OPTION',
    'SVG', 'CANVAS'
  ];

  private readonly concurrentRequests = 3;

  @ViewChild('carouselTrack', { static: false }) carouselTrack!: ElementRef;

  constructor(
    private tenantService: TenantService,
    private initService: InitService,
    private router: Router,
    private route: ActivatedRoute,
    private eventSvc: EventService,
    private telemetrySvc: AppTelemetryService,
    readonly http: HttpClient
  ) {
    const lang = localStorage.getItem('lang');
    if (lang) this.currentLanguage = lang;
    else this.currentLanguage = 'en';
  }

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id');
    this.tenant = this.initService.configDetails;
    this.logoHeight = this.normalizeLogoDimension(this.tenant?.branding?.height, 'height');
    this.logoWidth = this.normalizeLogoDimension(this.tenant?.branding?.width, 'width');
    this.normalizeSliderBanners();
    this.baseURl = this.initService.appConfig?.portalURL;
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
    this.resolveNavigation();
    this.resolveTitleAccents();
    this.resolveGalleryDecoration();
    this.resolveLoginButton();
    this.resolveFooter();
    this.showChatbot = resolveJagoChatbot(this.tenant).enabled;
    this.loading = false;
    if (this.tenant) {
      this.tenantService.applyTheme(this.tenant.theme);
      this.tenantService.updateTitle(this.tenant.content.title);
      this.tenantService.updateFavicon(this.tenant.branding.favicon);
    }
     this.telemetrySvc.raiseImpression();
  }

  private normalizeLogoDimension(value: unknown, property: 'height' | 'width'): string | null {
    if (typeof value !== 'string') return null;

    const normalized = value.trim().replace(/;+$/, '').trim();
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
    // The MyBharat header uses an object form of `navigation`; only the array form applies here.
    const navigation: TenantNavigation[] = Array.isArray(this.tenant?.navigation) ? this.tenant!.navigation : [];
    console.log('navigation--', navigation)
    this.navItems = navigation
      .filter(nav => nav && DefaultThemeComponent.isNavEnabled(nav))
      .map(nav => DefaultThemeComponent.buildNavItem(nav));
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
      type: DefaultThemeComponent.resolveNavType(nav),
      url,
      newTab: nav.newTab !== false,
      // `url` is the fallback so an item that only carries the url still scrolls;
      // both '#section' and 'section' are accepted
      sectionId: (nav.sectionId || url).replace(/^#/, ''),
      copyText: nav.copyText || nav.label || url,
      copiedLabel: nav.copiedLabel || DefaultThemeComponent.DEFAULT_COPIED_LABEL,
    };
  }

  /** Older configurations only carry a label and a url, they keep behaving as links. */
  private static resolveNavType(nav: TenantNavigation): TenantNavigationType {
    // matched case-insensitively, but the canonical spelling is returned since the template compares it exactly
    const type = String(nav.type || '').toLowerCase();
    const known = DefaultThemeComponent.NAV_TYPES.find(t => t.toLowerCase() === type);
    if (known) {
      return known;
    }
    return nav.label === 'Language' ? 'language' : 'link';
  }

  /** Scroll and copy items act on the page, links are left to the browser. */
  onNavClick(item: ResolvedNavItem, event: Event): void {
    if (item.type === 'scroll') {
      event.preventDefault();
      DefaultThemeComponent.scrollToSection(item.sectionId);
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

  private copyNavText(item: ResolvedNavItem): void {
    if (!item.copyText) {
      return;
    }
    DefaultThemeComponent.writeToClipboard(item.copyText)
      .then(() => {
        this.copiedNav = item;
        clearTimeout(this.copiedTimeout);
        this.copiedTimeout = setTimeout(() => {
          this.copiedNav = null;
        }, DefaultThemeComponent.COPIED_FEEDBACK_MS);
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
    DefaultThemeComponent.ACCENT_SECTIONS.forEach(section => {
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
    const length = size('length', DefaultThemeComponent.DEFAULT_ACCENT_LENGTH);
    const thickness = size('thickness', DefaultThemeComponent.DEFAULT_ACCENT_THICKNESS);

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
        ? DefaultThemeComponent.DEFAULT_ACCENT_IMAGE.horizontal
        : DefaultThemeComponent.DEFAULT_ACCENT_IMAGE.vertical),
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
    const defaults = DefaultThemeComponent.DEFAULT_GALLERY_DECORATION;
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
    this.footerImageStyle = this.footer ? DefaultThemeComponent.buildFooterImageStyle(footer) : {};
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
    const align = DefaultThemeComponent.FOOTER_ALIGN[footer.align || 'center']
      || DefaultThemeComponent.FOOTER_ALIGN.center;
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

  async onLanguageChange(event: any): Promise<void> {

    const targetLanguage =
      typeof event === 'string'
        ? event
        : event.target.value;

    this.currentLanguage = targetLanguage;

    localStorage.setItem('lang', targetLanguage);

    const version = ++this.translationVersion;

    // Restore original English text
    if (targetLanguage === 'eng') {

      this.originalTextMap.forEach((originalText, node) => {
        if (node.isConnected) {
          node.nodeValue = originalText;
        }
      });

      this.isTranslating = false;
      return;
    }

    this.isTranslating = true;

    await this.translatePage(targetLanguage, version);
  }

  private extractTextNodes(root: HTMLElement): {
      node: Text;
      originalText: string;
    }[] {

    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node: Node) => {

          const text = node.nodeValue?.trim();

          if (!text) {
            return NodeFilter.FILTER_REJECT;
          }

          const parent = node.parentElement;

          if (!parent) {
            return NodeFilter.FILTER_REJECT;
          }

          if (this.excludedTags.includes(parent.tagName)) {
            return NodeFilter.FILTER_REJECT;
          }

          if (
            parent.closest(
              '[data-no-translate], [contenteditable="true"], [nodtranslate]'
            )
            || this.EXCLUDED_TAGS.includes(parent.tagName)
          ) {
            return NodeFilter.FILTER_REJECT;
          }

          const style = window.getComputedStyle(parent);

          if (
            style.display === 'none' ||
            style.visibility === 'hidden' ||
            parent.getClientRects().length === 0
          ) {
            return NodeFilter.FILTER_REJECT;
          }

          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const nodes: {
      node: Text;
      originalText: string;
    }[] = [];

    while (walker.nextNode()) {

      const node = walker.currentNode as Text;

      if (!this.originalTextMap.has(node)) {
        this.originalTextMap.set(node, node.nodeValue ?? '');
      }

      nodes.push({
        node,
        originalText: this.originalTextMap.get(node)!
      });
    }

    return nodes;
  }

  private async translateText(
    text: string,
    targetLanguage: string
  ): Promise<string> {

    const cacheKey = `${this.sourceLanguage}_${targetLanguage}_${text}`;

    if (this.translationCache.has(cacheKey)) {
      return this.translationCache.get(cacheKey)!;
    }

    const payload = {
      text,
      source_language: this.sourceLanguage,
      target_language: targetLanguage
    };

    const response = await this.http
      .post<any>(this.translationApiUrl, payload)
      .pipe(timeout(70000))
      .toPromise();

    const translatedText = response?.translated_text;

    if (!translatedText) {
      throw new Error('Empty translation response');
    }

    this.translationCache.set(cacheKey, translatedText);

    return translatedText;
  }

  private async translatePage(
    targetLanguage: string,
    version: number
  ): Promise<void> {

    const textNodes = this.extractTextNodes(document.body);

    console.log('[Adivaani] Total text nodes:', textNodes.length);

    let completed = 0;
    let failed = 0;
    let index = 0;

    const worker = async (): Promise<void> => {

      while (
        index < textNodes.length &&
        version === this.translationVersion
      ) {

        const currentIndex = index++;
        const item = textNodes[currentIndex];

        if (!item.node.isConnected) {
          continue;
        }

        try {

          const translated = await this.translateText(
            item.originalText.trim(),
            targetLanguage
          );

          if (
            item.node.isConnected &&
            version === this.translationVersion
          ) {

            const originalText = item.originalText;

            const leadingWhitespaceLength =
              originalText.length - originalText.trimStart().length;

            const trailingWhitespaceLength =
              originalText.length - originalText.trimEnd().length;

            const leadingWhitespace = originalText.slice(
              0,
              leadingWhitespaceLength
            );

            const trailingWhitespace = originalText.slice(
              originalText.length - trailingWhitespaceLength
            );

            item.node.nodeValue =
              leadingWhitespace + translated + trailingWhitespace;
          }

          completed++;

        } catch (error) {

          failed++;

          console.error(
            '[Adivaani] Translation failed:',
            item.originalText,
            error
          );
        }

        console.log(
          `[Adivaani] Progress: ${completed + failed}/${textNodes.length}`
        );
      }
    };

    try {

      await Promise.all(
        Array.from(
          { length: this.concurrentRequests },
          () => worker()
        )
      );

    } finally {

      if (version === this.translationVersion) {
        this.isTranslating = false;
      }

      console.log('[Adivaani] Translation completed', {
        total: textNodes.length,
        successful: completed,
        failed
      });
    }
  }
}
