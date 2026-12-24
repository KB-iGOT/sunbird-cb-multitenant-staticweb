import { Component, HostListener, inject, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import {
  ResolvedHeroSlide,
  ResolvedHeroText,
  ResolvedNavigationItem,
  ResolvedShowcasedCourseStrip,
  TenantHeaderNavbar,
  TenantHeroAccent,
  TenantHeroImage,
  TenantHeroSection,
  TenantHeroStatistic,
  TenantHeroStatisticText,
  TenantHeroStatisticTextStyle,
  TenantHeroText,
  TenantHeroTextStyle,
  TenantFooterSection,
  TenantNavigationItem,
  TenantNavigationItemStyle,
  TenantShowcasedCourseSection,
  TenantShowcasedCourseStyle,
  TenantVolunteerInformationTextStyle,
} from '../../models/tenant.interface';
import { InitService } from '../../services/init.service';
import { DefaultThemeComponent } from '../default-theme/default-theme.component';

type NavigationStyles = { button: TenantNavigationItemStyle; login?: TenantNavigationItemStyle };

/**
 * MyBharat landing page, rendered when the form configuration names the `mybharat` theme.
 * Extends the default theme with API-driven sections: header navigation, hero, volunteer
 * information, showcased course strips and footer. Each one renders only when its
 * configuration enables it, otherwise the default section is used.
 */
@Component({
  selector: 'app-mybharat-theme',
  templateUrl: './mybharat-theme.component.html',
  styleUrls: ['../default-theme/default-theme.component.scss', './mybharat-theme.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class MybharatThemeComponent extends DefaultThemeComponent implements OnInit, OnDestroy {
  private static readonly NAVIGATION_TYPES = ['scroll', 'internal', 'external', 'dropdown', 'login'];
  /** Configuration shared by every course strip, so the API sends only strip-specific values. */
  private static readonly COURSE_STRIP_DEFAULTS = {
    disableTranslate: true,
    type: 'learningContent',
    sliderConfig: { showNavs: true, showDots: true, maxWidgets: 100, showNavsSpacing: true },
    stripConfig: { cardSubType: 'card-portrait-lib', hideShowAll: true },
    loader: true,
    loaderConfig: { cardSubType: 'card-portrait-lib-skeleton' },
    tabs: [],
    filters: [],
    stripRequestType: 'get',
    stripRequestFor: 'search',
    onTabClickRequest: false,
  };
  private static readonly HERO_TEXT = {
    tagline: 'Learn & Grow', heading: 'Discover Your\nPotential',
    subheading: 'Turn Your Passion Into Action', description: '',
  };
  /** Hero text keys and the CSS property each one sets through `--hero-<property>`. */
  private static readonly HERO_TEXT_PROPERTIES: { [key: string]: string } = {
    fontFamily: 'font-family', fontSize: 'font-size', textColor: 'color', fontWeight: 'font-weight',
    fontStyle: 'font-style', lineHeight: 'line-height', letterSpacing: 'letter-spacing',
    textAlign: 'text-align', margin: 'margin',
  };
  private static readonly HERO_MOBILE_TEXT_KEYS = ['fontSize', 'lineHeight', 'margin', 'letterSpacing', 'textAlign'];

  /** Complete header width from branding; null preserves the container-balanced layout. */
  headerWidth: string | null = null;
  headerPaddingHorizontal: string | null = null;
  headerPaddingVertical: string | null = null;
  externalPortalURL = '';
  navbarEnabled = false;
  navigationItems: ResolvedNavigationItem[] = [];
  navbarStyle: { [key: string]: string } = {};
  navListStyle: { [key: string]: string } = {};
  dropdownStyle: { [key: string]: string } = {};
  mobileMenuOpen = false;
  /** The header renders when either its brand section or its navigation is shown. */
  headerVisible = true;
  headerBrandVisible = true;
  /** Applies the header-navbar container styles and the drawer layout. */
  headerStyled = false;
  heroEnabled = false;
  heroStyle: { [key: string]: string } = {};
  /** Null when no overlay is configured, so none is rendered. */
  heroOverlayStyle: { [key: string]: string } | null = null;
  heroContent: { [key: string]: ResolvedHeroText } = {};
  heroAccentStyles: { top: { [key: string]: string }; bottom: { [key: string]: string } } = {
    top: {}, bottom: {},
  };
  heroAccentVisible = { top: false, bottom: false };
  heroCarouselStyle: { [key: string]: string } = {};
  heroIndicatorStyle: { [key: string]: string } = {};
  heroSlides: ResolvedHeroSlide[] = [];
  heroSlideIndex = 0;
  heroIndicatorsVisible = false;
  heroShape = 'default';
  heroDecorativeImages: { position: string; url: string }[] = [];
  heroRegistration: {
    visible: boolean;
    icon: string;
    iconName: string;
    iconAlt: string;
    text: ResolvedHeroText;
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
  heroStatistics: Array<{
    icon: string;
    iconName: string;
    iconAlt: string;
    title: { text: string; style: { [key: string]: string } };
    description: { text: string; style: { [key: string]: string } };
  }> = [];
  heroStatisticsStyle: { [key: string]: string } = {};
  heroMarqueeItems: string[] = [];
  heroMarqueeStyle: { [key: string]: string } = {};
  heroMarqueePaused = false;
  heroMarqueePauseOnHover = true;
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
  showcasedCourseStrips: ResolvedShowcasedCourseStrip[] = [];
  footerEnabled = false;
  footerStyle: { [key: string]: string } = {};
  footerTextStyle: { [key: string]: string } = {};
  footerLogo = { src: '', alt: '', style: {} as { [key: string]: string } };
  footerLeftText = '';
  footerItems: string[] = [];
  openDropdown: ResolvedNavigationItem | null = null;
  private heroAutoplay = false;
  private heroAutoplayInterval = 5000;
  private heroTimer: any;

  // The base class keeps its own references private.
  private readonly appInit = inject(InitService);
  private readonly appRouter = inject(Router);

  override ngOnInit(): void {
    super.ngOnInit();
    this.externalPortalURL = this.appInit.appConfig.externalPortalURL;
    this.resolveHeaderBranding();
    this.resolveShowcasedCourses();
    this.resolveHeaderNavigation();
    this.resolveHero();
    this.resolveVolunteerInformation();
    this.resolveFooterSection();
  }

  override ngOnDestroy(): void {
    this.stopHeroAutoplay();
    super.ngOnDestroy();
  }

  private resolveHeaderBranding(): void {
    const branding = this.tenant?.branding;
    this.headerWidth = MybharatThemeComponent.validStyle('width', branding?.headerWidth) || null;
    this.headerPaddingHorizontal = MybharatThemeComponent.validStyle('padding-left', branding?.headerPaddingHorizontal) || null;
    this.headerPaddingVertical = MybharatThemeComponent.validStyle('padding-top', branding?.headerPaddingVertical) || null;
  }

  /**
   * Resolves the header from `header-navbar` (container and brand section) and the object
   * form of `navigation` (buttons). The former `custom-header-navbar`/`custom-navigation`
   * keys are read when the new ones are absent; there the navbar flag enables the buttons.
   */
  private resolveHeaderNavigation(): void {
    const tenant = this.tenant;
    const headerNavbar = tenant?.['header-navbar'];
    const navigation = tenant?.navigation;
    const section = navigation && !Array.isArray(navigation) ? navigation : undefined;
    const navbar = headerNavbar ?? tenant?.['custom-header-navbar'];
    const items = section ? section.items : tenant?.['custom-navigation'];
    const { backgroundColor, textColor, fontSize, fontWeight, padding } = section?.buttonStyle ?? {};
    const styles = { button: { backgroundColor, textColor, fontSize, fontWeight, padding }, login: section?.loginStyle };

    this.navigationItems = Array.isArray(items)
      ? items.filter(item => this.isValidNavigationItem(item)).map(item => this.buildNavigationItem(item, styles))
      : [];
    this.navbarEnabled = this.navigationItems.length > 0 &&
      (section ? section.active !== false : navbar?.active === true);
    this.headerBrandVisible = headerNavbar?.active !== false;
    this.headerVisible = this.headerBrandVisible || this.navbarEnabled;
    this.headerStyled = this.navbarEnabled || !!headerNavbar;

    if (!this.headerStyled) {
      this.navbarStyle = {};
      this.navListStyle = {};
      this.dropdownStyle = {};
      return;
    }

    const css = MybharatThemeComponent.validStyle;
    const dropdown = section?.dropdown ?? {};
    this.navbarStyle = this.buildNavbarStyle(navbar ?? {});
    this.navListStyle = {
      '--nav-align': MybharatThemeComponent.resolveAlignment(section?.alignment ?? navbar?.navigationAlignment),
      '--nav-gap': css('gap', section?.buttonSpacing ?? navbar?.navigationButtonSpacing),
    };
    this.dropdownStyle = {
      '--nav-dropdown-width': css('width', dropdown.width ?? navbar?.dropdownWidth),
      'background-color': css('background-color', dropdown.backgroundColor ?? navbar?.dropdownBackgroundColor),
      gap: css('gap', dropdown.itemSpacing ?? navbar?.dropdownItemSpacing),
      'border-radius': css('border-radius', dropdown.borderRadius ?? navbar?.dropdownBorderRadius),
    };
  }

  private buildNavbarStyle(navbar: TenantHeaderNavbar): { [key: string]: string } {
    // Shared branding values take priority. Existing header-navbar values remain
    // the fallback so older form configurations continue to render unchanged.
    const horizontal = this.headerPaddingHorizontal
      ?? MybharatThemeComponent.validStyle('padding-left', navbar.paddingHorizontal);
    const vertical = this.headerPaddingVertical
      ?? MybharatThemeComponent.validStyle('padding-top', navbar.paddingVertical);
    return {
      '--nav-height': MybharatThemeComponent.validStyle('height', navbar.height),
      '--nav-width': MybharatThemeComponent.validStyle('width', navbar.width),
      '--nav-max-width': MybharatThemeComponent.validStyle('max-width', navbar.maxWidth),
      'background-color': MybharatThemeComponent.validStyle('background-color', navbar.backgroundColor),
      '--nav-padding-x': horizontal,
      '--nav-padding-y': vertical,
      'border-radius': MybharatThemeComponent.validStyle('border-radius', navbar.borderRadius),
    };
  }

  private isValidNavigationItem(item: TenantNavigationItem): boolean {
    if (!item || item.active === false || !String(item.label ?? '').trim()) return false;
    const type = String(item.type ?? '').toLowerCase();
    if (MybharatThemeComponent.NAVIGATION_TYPES.indexOf(type) < 0) return false;
    if (type === 'dropdown') {
      return Array.isArray(item.children) && item.children.some(child => this.isValidNavigationItem(child));
    }
    if (type === 'scroll') {
      if (item.sectionId) return !!MybharatThemeComponent.cleanSectionId(item.sectionId);
      return !!MybharatThemeComponent.cleanSectionId(item.url);
    }
    if (type === 'internal') return MybharatThemeComponent.isSafeInternalUrl(item.url);
    if (type === 'external') return MybharatThemeComponent.isSafeExternalUrl(item.url);
    return type === 'login' && !!this.loginHref(item);
  }

  /** The section's common style (Login has its own), overridden by an item's own `style`. */
  private buildNavigationItem(item: TenantNavigationItem, styles: NavigationStyles): ResolvedNavigationItem {
    const children = Array.isArray(item.children)
      ? item.children.filter(child => this.isValidNavigationItem(child)).map(child => this.buildNavigationItem(child, styles))
      : [];
    const type = String(item.type).toLowerCase();
    let sectionId = MybharatThemeComponent.cleanSectionId(item.sectionId);
    if (!sectionId) sectionId = MybharatThemeComponent.cleanSectionId(item.url);
    return {
      ...item,
      label: String(item.label).trim(),
      type: type as any,
      sectionId,
      styleMap: MybharatThemeComponent.buildNavigationItemStyle({
        ...(type === 'login' ? styles.login : styles.button), ...item.style,
      }),
      children,
    };
  }

  private static buildNavigationItemStyle(config: TenantNavigationItemStyle): { [key: string]: string } {
    return {
      'background-color': MybharatThemeComponent.validStyle('background-color', config.backgroundColor),
      color: MybharatThemeComponent.validStyle('color', config.textColor),
      'font-size': MybharatThemeComponent.validStyle('font-size', config.fontSize),
      'font-weight': MybharatThemeComponent.validStyle('font-weight', config.fontWeight),
      'border-color': MybharatThemeComponent.validStyle('border-color', config.borderColor),
      'border-width': MybharatThemeComponent.validStyle('border-width', config.borderWidth),
      'border-radius': MybharatThemeComponent.validStyle('border-radius', config.borderRadius),
      width: MybharatThemeComponent.validStyle('width', config.width),
      height: MybharatThemeComponent.validStyle('height', config.height),
      padding: MybharatThemeComponent.validStyle('padding', config.padding),
    };
  }

  /**
   * Gives every course strip its own widget instance. This is required because
   * the consumption component keeps request/loading state by strip key and
   * resolves the See All label from the first strip in its widget data.
   * Strips carry only their own values; the shared configuration and the
   * section's common `styleData` are filled in here, a strip's values winning.
   */
  private resolveShowcasedCourses(): void {
    this.showcasedCourseStrips = [];
    const content = this.tenant?.content;
    // Only the MY Bharat form has top-level strips; anything else under
    // `showcasedCourses` belongs to the default themes.
    const current = Array.isArray(content?.showcasedCourses?.strips) ? content!.showcasedCourses : undefined;
    const config: TenantShowcasedCourseSection | undefined = current ?? content?.['custom-showcasedCourses'];
    const widgetData = current ? {} : config?.stripWidgetData;
    const strips = current ? current.strips : widgetData?.strips;
    if (!config || config.active !== true || !Array.isArray(strips)) return;

    const css = MybharatThemeComponent.validStyle;
    const usedKeys = new Set<string>();
    const usedSectionIds = new Set<string>();
    strips.forEach(strip => {
      if (!strip || strip.active !== true) return;
      const key = String(strip.key ?? '').trim();
      const sectionId = MybharatThemeComponent.cleanCourseSectionId(strip.sectionId);
      const title = String(strip.title ?? '').trim();
      if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(key) || !sectionId || !title ||
        usedKeys.has(key) || usedSectionIds.has(sectionId)) return;
      usedKeys.add(key);
      usedSectionIds.add(sectionId);

      const styleData: TenantShowcasedCourseStyle = { ...config.styleData, ...strip.styleData };
      // A fresh copy per strip, so the widget cannot share state between strips.
      const defaults = JSON.parse(JSON.stringify(MybharatThemeComponent.COURSE_STRIP_DEFAULTS));
      const resolvedStrip = {
        ...defaults,
        ...strip,
        key,
        sectionId,
        title,
        stripConfig: {
          ...defaults.stripConfig,
          ...strip.stripConfig,
          publicCard: { ...strip.stripConfig?.publicCard, baseUrl: this.baseURl },
        },
        viewMoreUrl: strip.viewMoreUrl && { viewMoreText: 'SEE ALL COURSES', ...strip.viewMoreUrl },
        request: strip.request && { playlistRead: { type: 'ORG_FEATURED_COURSES' }, ...strip.request },
      };
      this.showcasedCourseStrips.push({
        key,
        sectionId,
        title,
        description: MybharatThemeComponent.safeText(strip.description),
        style: {
          '--course-strip-height': css('height', styleData.height),
          '--course-strip-width': css('width', styleData.width),
          '--course-strip-background': css('background-color', styleData.backgroundColor),
          '--course-title-color': css('color', styleData.titleColor),
          '--course-title-size': css('font-size', styleData.titleFontSize),
          '--course-title-weight': css('font-weight', styleData.titleFontWeight),
          '--course-title-underline': css('background-color', styleData.titleUnderlineColor),
          '--course-title-underline-width': css('width', styleData.titleUnderlineWidth) ||
            css('width', strip.titleUnderlineWidth),
          '--course-description-color': css('color', styleData.descriptionColor ?? styleData.descriptionTextColor),
          '--course-description-size': css('font-size', styleData.descriptionFontSize),
          '--course-description-weight': css('font-weight', styleData.descriptionFontWeight),
          '--course-description-align': this.keywordOr(styleData.descriptionTextAlignment,
            ['left', 'center', 'right', 'justify'], ''),
        },
        widgetData: { ...widgetData, strips: [resolvedStrip] },
      });
    });
  }

  private static validStyle(property: string, value: unknown): string {
    if ((typeof value !== 'string' && typeof value !== 'number') || String(value).trim() === '') return '';
    // Form values occasionally include a CSS declaration terminator (for example
    // `70px;`). Accept it as data, without allowing additional declarations.
    const normalized = MybharatThemeComponent.stripCssTerminators(String(value));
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

  private static cleanCourseSectionId(value: unknown): string {
    if (typeof value !== 'string') return '';
    const sectionId = value.trim().replace(/^#/, '');
    return /^[A-Za-z][A-Za-z0-9_-]*$/.test(sectionId) ? sectionId : '';
  }

  /**
   * Resolves the optional hero once, keeping template expressions small and predictable.
   * Only configured values are emitted; every default lives in the stylesheet as a
   * `var()` fallback, so an empty value removes the inline property and the default applies.
   */
  private resolveHero(): void {
    this.stopHeroAutoplay();
    const config = this.tenant?.['hero-section'] ?? this.tenant?.['custom-hero-section'];
    this.heroEnabled = config?.active === true;
    if (!this.heroEnabled || !config) return;

    const css = MybharatThemeComponent.validStyle;
    const style: any = config.styleData ?? {};
    const responsive: any = style.responsive ?? {};
    const overlay: any = style.backgroundOverlay;
    const backgroundImage = MybharatThemeComponent.safeImageUrl(style.backgroundImage);
    // A concrete height takes priority over a contradictory minHeight. It is
    // applied as a minimum target so configured content is never clipped.
    const effectiveMinHeight = (source: any) => {
      const height = css('height', source.height);
      return height && height !== 'auto' ? height : css('min-height', source.minHeight);
    };
    this.heroStyle = {
      '--hero-width': css('width', style.width),
      '--hero-effective-min-height': effectiveMinHeight(style),
      '--hero-padding': css('padding', style.padding),
      'background-color': css('background-color', style.backgroundColor),
      'background-image': backgroundImage ? `url("${backgroundImage.replace(/"/g, '%22')}")` : '',
      'background-size': this.keywordOr(style.backgroundSize, ['auto', 'cover', 'contain'], ''),
      'background-position': css('background-position', style.backgroundPosition),
      'background-repeat': this.keywordOr(style.backgroundRepeat, ['repeat', 'repeat-x', 'repeat-y', 'no-repeat'], ''),
      '--hero-content-width': css('width', style.contentWidth),
      '--hero-carousel-width': css('width', style.carouselWidth),
      '--hero-gap': css('gap', style.columnGap),
      '--hero-mobile-width': css('width', responsive.width),
      '--hero-mobile-effective-min-height': effectiveMinHeight(responsive),
      '--hero-mobile-padding': css('padding', responsive.padding),
      '--hero-mobile-content-width': css('width', responsive.contentWidth),
      '--hero-mobile-carousel-width': css('width', responsive.carouselWidth),
      '--hero-mobile-gap': css('gap', responsive.columnGap),
      '--hero-mobile-direction': responsive.layout === 'row' ? 'row' : '',
    };
    this.heroOverlayStyle = overlay && overlay.active !== false ? {
      'background-color': css('background-color', overlay.backgroundColor),
      opacity: this.numberStyle(overlay.opacity, 0, 1),
    } : null;

    const content = config.content ?? {};
    const texts = MybharatThemeComponent.HERO_TEXT;
    this.heroContent = {
      tagline: this.resolveHeroText(content.tagline, texts.tagline),
      heading: this.resolveHeroText(content.heading, texts.heading),
      subheading: this.resolveHeroText(content.subheading, texts.subheading, content.bodyStyle),
      description: this.resolveHeroText(content.description, texts.description, content.bodyStyle),
    };
    this.resolveHeroAccents(content.topAccent, content.bottomAccent);
    this.resolveHeroRegistration(content.registrationCard);
    this.resolveHeroCarousel(config);
    this.resolveHeroStatistics(config.statistics);
    this.resolveHeroMarquee(config);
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
    this.volunteerInformationHeading = MybharatThemeComponent.safeText(config.heading);
    this.volunteerInformationTitle = {
      highlight: MybharatThemeComponent.safeText(config.title?.highlight),
      text: MybharatThemeComponent.safeText(config.title?.text),
      subText: MybharatThemeComponent.safeText(config.title?.subText),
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
        icon: MybharatThemeComponent.safeImageUrl(item.icon),
        title: MybharatThemeComponent.safeText(item.title),
        description: MybharatThemeComponent.safeText(item.description),
      }))
      .filter(item => !!item.icon || !!item.title || !!item.description) : [];

    const volunteerImageWidth = this.styleOr('width', config.image?.width, '572px');
    this.volunteerInformationImage = {
      src: MybharatThemeComponent.safeImageUrl(config.image?.src),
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

  /**
   * Accepts a plain string as shorthand for `{ text }`. Typography comes from the stylesheet
   * unless configured; `common` is a shared style that the block's own `style` overrides.
   */
  private resolveHeroText(config: string | TenantHeroText | undefined,
    fallbackText: string, common?: TenantHeroTextStyle): ResolvedHeroText {
    const value = typeof config === 'string' ? { text: config } as TenantHeroText : config;
    const text = value?.text != null ? String(value.text).trim() : fallbackText;
    const style = { ...common, ...value?.style };
    const gradient = MybharatThemeComponent.validGradient(style.backgroundGradient);
    const properties = MybharatThemeComponent.HERO_TEXT_PROPERTIES;
    const vars = (source: any, prefix: string, keys: string[]) => keys.reduce((result, key) => {
      const resolved = MybharatThemeComponent.validStyle(properties[key], source?.[key]);
      return resolved ? { ...result, [prefix + properties[key]]: resolved } : result;
    }, {} as { [key: string]: string });
    return {
      active: value?.active !== false && !!text,
      text,
      style: {
        ...vars(style, '--hero-', Object.keys(properties)),
        ...vars(value?.responsive, '--hero-mobile-', MybharatThemeComponent.HERO_MOBILE_TEXT_KEYS),
        ...(gradient ? { '--hero-text-gradient': gradient } : {}),
      },
    };
  }

  /** An accent renders only when it is configured and not switched off. */
  private resolveHeroAccents(top?: TenantHeroAccent, bottom?: TenantHeroAccent): void {
    const css = MybharatThemeComponent.validStyle;
    const resolve = (accent: TenantHeroAccent | undefined) => ({
      width: css('width', accent?.width),
      height: css('height', accent?.height),
      'background-color': css('background-color', accent?.backgroundColor),
      margin: css('margin', accent?.margin),
    });
    this.heroAccentVisible = { top: !!top && top.active !== false, bottom: !!bottom && bottom.active !== false };
    this.heroAccentStyles = { top: resolve(top), bottom: resolve(bottom) };
  }

  private resolveHeroRegistration(
    config: NonNullable<TenantHeroSection['content']>['registrationCard'] | undefined
  ): void {
    const image = config?.image;
    const youthConfig = config?.['youth-register-images'];
    const configuredYouthImages = MybharatThemeComponent.youthRegistrationImageValues(youthConfig?.images);
    const youthImages = youthConfig?.active === false ? [] :
      configuredYouthImages
        .map(item => typeof item === 'string'
          ? { url: MybharatThemeComponent.safeImageUrl(item), alt: '' }
          : {
            url: MybharatThemeComponent.safeImageUrl(item?.url),
            alt: MybharatThemeComponent.safeText(item?.alt),
          })
        .filter(item => !!item.url);
    const imageUrl = youthImages.length || image?.active === false ? '' :
      MybharatThemeComponent.safeImageUrl(image?.url);
    const icon = MybharatThemeComponent.safeImageUrl(config?.icon);
    const iconName = MybharatThemeComponent.safeMaterialIcon(config?.icon);
    const text = this.resolveHeroText(config?.text, '');

    this.heroRegistration = {
      visible: config?.active !== false && (!!icon || !!iconName || text.active || !!imageUrl || !!youthImages.length),
      icon,
      iconName,
      iconAlt: typeof config?.iconAlt === 'string' ? config.iconAlt : '',
      text,
      imageUrl,
      registrationAlt: typeof image?.alt === 'string' ? image.alt : '',
      imageStyle: this.resolveHeroImageStyle(image),
      imageAlignment: this.keywordOr(image?.alignment, ['left', 'center', 'right'], 'left'),
      youthImages,
      badgeText: youthImages.length ? MybharatThemeComponent.safeText(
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

  private resolveHeroImageStyle(image?: TenantHeroImage): { [key: string]: string } {
    return {
      width: MybharatThemeComponent.validStyle('width', image?.width),
      height: MybharatThemeComponent.validStyle('height', image?.height),
    };
  }

  private resolveHeroStatistics(config: TenantHeroSection['statistics']): void {
    const items = config?.active === false || !Array.isArray(config?.items) ? [] : (config?.items ?? []);
    this.heroStatistics = items
      .filter((item): item is TenantHeroStatistic => !!item && item.active !== false)
      .map(item => ({
        icon: MybharatThemeComponent.safeImageUrl(item.icon),
        iconName: MybharatThemeComponent.safeMaterialIcon(item.icon),
        iconAlt: typeof item.iconAlt === 'string' ? item.iconAlt : '',
        title: this.resolveHeroStatisticText(item.title, config?.titleStyle),
        description: this.resolveHeroStatisticText(item.description, config?.descriptionStyle),
      }))
      .filter(item => !!item.icon || !!item.iconName || !!item.title.text || !!item.description.text);
    this.heroStatisticsStyle = {
      '--hero-stat-background': MybharatThemeComponent.validStyle('background-color', config?.backgroundColor),
    };
  }

  /** Merges the section's common text style with the item's own overrides. */
  private resolveHeroStatisticText(config: string | TenantHeroStatisticText | undefined,
    common: TenantHeroStatisticTextStyle | undefined): { text: string; style: { [key: string]: string } } {
    const value = typeof config === 'string' ? { text: config } as TenantHeroStatisticText : config;
    const style = { ...common, ...value?.style };
    const css = MybharatThemeComponent.validStyle;
    return {
      text: value?.text != null ? String(value.text).trim() : '',
      style: {
        '--hero-stat-font-family': css('font-family', style.fontFamily),
        '--hero-stat-font-size': css('font-size', style.fontSize),
        '--hero-stat-color': css('color', style.textColor),
        '--hero-stat-align': this.keywordOr(style.textAlign ?? style.textAlignment, ['left', 'center', 'right'], ''),
        '--hero-stat-weight': css('font-weight', style.fontWeight),
      },
    };
  }

  private resolveHeroCarousel(config: TenantHeroSection): void {
    const css = MybharatThemeComponent.validStyle;
    const slider = config.sliderData ?? {};
    const style: any = slider.styleData ?? {};
    const mobile: any = style.responsive ?? {};
    const rawSlides = slider.active === false || !Array.isArray(slider.sliders) ? [] : slider.sliders;
    this.heroSlides = rawSlides.filter(slide => !!slide && slide?.active !== false).map(slide => {
      const banners = slide.banners ?? {};
      // `image` serves every breakpoint; a breakpoint banner, when present, replaces it.
      const fallback = MybharatThemeComponent.firstSafeImage([
        slide.image, banners.xl, banners.l, banners.m, banners.s, banners.xs, banners.xxl,
      ]);
      if (!fallback) return null;
      return {
        ...slide,
        banners: {
          xs: MybharatThemeComponent.firstSafeImage([banners.xs, fallback]),
          s: MybharatThemeComponent.firstSafeImage([banners.s, fallback]),
          xl: MybharatThemeComponent.firstSafeImage([banners.xl, fallback]),
          xxl: MybharatThemeComponent.firstSafeImage([banners.xxl, fallback]),
        },
      } as ResolvedHeroSlide;
    }).filter((slide): slide is ResolvedHeroSlide => !!slide);
    this.heroSlideIndex = 0;
    this.heroShape = this.keywordOr(style.shape,
      ['default', 'rounded', 'square', 'oval', 'custom'], 'custom');
    const decorative = slider.decorativeImages ?? {};
    this.heroDecorativeImages = [
      { position: 'upper-left', url: MybharatThemeComponent.safeImageUrl(decorative.upperLeft) },
      { position: 'upper-right', url: MybharatThemeComponent.safeImageUrl(decorative.upperRight) },
      { position: 'lower-right', url: MybharatThemeComponent.safeImageUrl(decorative.lowerRight) },
    ].filter(item => !!item.url);
    // Any configured side sets the whole margin; unset sides keep their usual values.
    const margin = (source: any, top: string) => {
      const sides = ['Top', 'Right', 'Bottom', 'Left'].map(side => css('margin-' + side.toLowerCase(), source['margin' + side]));
      return sides.some(Boolean) ? sides.map((side, index) => side || (index ? '0px' : top)).join(' ') : '';
    };
    this.heroCarouselStyle = {
      '--hero-carousel-image-width': css('width', style.width),
      '--hero-carousel-height': css('height', style.customHeight),
      '--hero-carousel-radius': css('border-radius', style.borderRadius),
      '--hero-carousel-margin': margin(style, '20px'),
      '--hero-object-fit': this.keywordOr(style.objectFit, ['cover', 'contain', 'fill', 'none', 'scale-down'], ''),
      '--hero-object-position': css('object-position', style.objectPosition),
      '--hero-transition': this.numberStyle(style.transitionDuration, 0, 60000, 'ms'),
      '--hero-mobile-carousel-image-width': css('width', mobile.width),
      '--hero-mobile-carousel-height': css('height', mobile.customHeight),
      '--hero-mobile-radius': css('border-radius', mobile.borderRadius),
      '--hero-mobile-carousel-margin': margin(mobile, '16px'),
    };
    const indicators: any = slider.indicators ?? {};
    const indicatorMobile: any = indicators.responsive ?? {};
    this.heroIndicatorsVisible = indicators.active !== false && this.heroSlides.length > 1;
    this.heroIndicatorStyle = {
      '--hero-indicators-width': css('width', style.width),
      '--hero-indicator-width': css('width', indicators.width),
      '--hero-indicator-height': css('height', indicators.height),
      '--hero-indicator-gap': css('gap', indicators.gap),
      '--hero-indicator-justify': this.resolveFlexAlignment(indicators.alignment),
      '--hero-indicator-radius': css('border-radius', indicators.borderRadius),
      '--hero-indicator-active': css('color', indicators.activeColor),
      '--hero-indicator-inactive': css('color', indicators.inactiveColor),
      '--hero-indicator-margin': css('margin-top', indicators.marginTop),
      '--hero-mobile-indicator-width': css('width', indicatorMobile.width),
      '--hero-mobile-indicator-height': css('height', indicatorMobile.height),
      '--hero-mobile-indicator-gap': css('gap', indicatorMobile.gap),
      '--hero-mobile-indicator-justify': this.resolveFlexAlignment(indicatorMobile.alignment),
      '--hero-mobile-indicator-margin': css('margin-top', indicatorMobile.marginTop),
      '--hero-mobile-indicators-width': css('width', mobile.width),
    };
    this.heroAutoplay = style.autoplay !== false && this.heroSlides.length > 1;
    this.heroAutoplayInterval = this.validNumber(style.autoplayInterval, 100, 3600000, 5000);
    this.startHeroAutoplay();
  }

  private resolveHeroMarquee(config: TenantHeroSection): void {
    const css = MybharatThemeComponent.validStyle;
    const marquee = config.marquee ?? {};
    const style: any = marquee.styleData ?? {};
    const mobile: any = style.responsive ?? {};
    this.heroMarqueeItems = marquee.active === false || !Array.isArray(marquee.items) ? [] : marquee.items
      .map(item => typeof item === 'string' ? item : item?.active === false ? '' : item?.text)
      .map(text => MybharatThemeComponent.safeText(text))
      .filter(text => !!text);
    this.heroMarqueePauseOnHover = style.pauseOnHover !== false;
    const backgroundColor = css('background-color', style.backgroundColor);
    this.heroMarqueeStyle = {
      '--hero-marquee-width': css('width', style.width),
      '--hero-marquee-height': css('height', style.height),
      'background-color': backgroundColor,
      // A configured gradient composes with the colour. A colour configured on its
      // own replaces the default gradient instead of sitting underneath it.
      'background-image': MybharatThemeComponent.validGradient(style.backgroundGradient) || (backgroundColor ? 'none' : ''),
      'font-family': css('font-family', style.fontFamily),
      '--hero-marquee-font-size': css('font-size', style.fontSize),
      color: css('color', style.textColor),
      'font-weight': css('font-weight', style.fontWeight),
      '--hero-marquee-letter-spacing': css('letter-spacing', style.letterSpacing),
      'text-transform': this.keywordOr(style.textTransform, ['none', 'capitalize', 'uppercase', 'lowercase'], ''),
      '--hero-marquee-separator': style.separator != null ? `"${String(style.separator).replace(/"/g, '\\"')}"` : '',
      '--hero-marquee-spacing': css('gap', style.itemSpacing),
      '--hero-marquee-duration': this.numberStyle(style.animationDuration, 1, 3600, 's'),
      '--hero-marquee-direction': style.direction === 'right' ? 'reverse' : '',
      '--hero-mobile-marquee-width': css('width', mobile.width),
      '--hero-mobile-marquee-height': css('height', mobile.height),
      '--hero-mobile-marquee-font-size': css('font-size', mobile.fontSize),
      '--hero-mobile-marquee-letter-spacing': css('letter-spacing', mobile.letterSpacing),
      '--hero-mobile-marquee-spacing': css('gap', mobile.itemSpacing),
    };
  }

  private styleOr(property: string, value: unknown, fallback: any): string {
    const resolved = MybharatThemeComponent.validStyle(property, value);
    if (resolved) return resolved;
    return MybharatThemeComponent.validStyle(property, fallback);
  }

  private keywordOr(value: unknown, allowed: string[], fallback: string): string {
    const isPrimitive = typeof value === 'string' || typeof value === 'number';
    const normalized = isPrimitive ? String(value).trim().toLowerCase() : '';
    return allowed.indexOf(normalized) > -1 ? normalized : fallback;
  }

  /** Maps left/center/right to flex alignment; '' when unset, leaving the stylesheet default. */
  private resolveFlexAlignment(value: unknown): string {
    const alignment = this.keywordOr(value, ['left', 'center', 'right'], '');
    if (alignment === 'left') return 'flex-start';
    if (alignment === 'right') return 'flex-end';
    return alignment;
  }

  private validNumber(value: unknown, min: number, max: number, fallback: number): number {
    if (value === '' || value === null || value === undefined) return fallback;
    const number = Number(value);
    return Number.isFinite(number) && number >= min && number <= max ? number : fallback;
  }

  /** A number with its unit when in range, otherwise '' so the stylesheet default applies. */
  private numberStyle(value: unknown, min: number, max: number, unit = ''): string {
    const number = this.validNumber(value, min, max, Number.NaN);
    return Number.isNaN(number) ? '' : `${number}${unit}`;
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
      const safe = MybharatThemeComponent.safeImageUrl(value);
      if (safe) return safe;
    }
    return '';
  }

  private static validGradient(value: unknown): string {
    const gradient = typeof value === 'string' ? value.trim() : '';
    return /^(?:linear|radial)-gradient\([^;{}]+\)$/i.test(gradient) ? gradient : '';
  }

  selectHeroSlide(index: number): void {
    if (index < 0 || index >= this.heroSlides.length) return;
    this.heroSlideIndex = index;
    this.startHeroAutoplay();
  }

  onHeroImageError(event: Event): void {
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
    if (image.parentElement?.classList.contains('hero-decoration')) {
      image.parentElement.hidden = true;
    }
  }

  toggleHeroMarquee(): void {
    this.heroMarqueePaused = !this.heroMarqueePaused;
  }

  private startHeroAutoplay(): void {
    this.stopHeroAutoplay();
    if (!this.heroAutoplay) return;
    this.heroTimer = setInterval(() => {
      this.heroSlideIndex = (this.heroSlideIndex + 1) % this.heroSlides.length;
    }, this.heroAutoplayInterval);
  }

  private stopHeroAutoplay(): void {
    if (this.heroTimer) clearInterval(this.heroTimer);
    this.heroTimer = null;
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

  navigationHref(item: ResolvedNavigationItem): string | null {
    if (item.type === 'external') return item.url ?? null;
    if (item.type === 'internal') return item.url ?? null;
    if (item.type === 'scroll') return `#${item.sectionId}`;
    if (item.type === 'login') return this.loginHref(item);
    return null;
  }

  /**
   * The Login item's own `url`, else the former `content.loginButton.link`, joined to
   * `externalPortalURL`. When neither is configured, the tenant's `appConfig.portalURL`
   * (already a complete login URL) is used, so an active Login item is not dropped.
   */
  private loginHref(item: TenantNavigationItem): string | null {
    const link = String(item.url || this.tenant?.content?.loginButton?.link || '').trim();
    if (link) return `${this.externalPortalURL.replace(/\/$/, '')}/${link.replace(/^\//, '')}`;
    const portalURL = String(this.appInit.appConfig?.portalURL ?? '').trim();
    return portalURL && MybharatThemeComponent.isSafeExternalUrl(portalURL) ? portalURL : null;
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
    if (!this.mobileMenuOpen) this.openDropdown = null;
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen = false;
    this.openDropdown = null;
  }

  onNavigationClick(item: ResolvedNavigationItem, event: Event): void {
    if (item.type === 'dropdown') {
      event.preventDefault();
      this.openDropdown = this.openDropdown === item ? null : item;
      return;
    }
    this.openDropdown = null;
    this.mobileMenuOpen = false;
    if (item.type === 'scroll') {
      event.preventDefault();
      document.getElementById(item.sectionId ?? '')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (item.type === 'internal') {
      event.preventDefault();
      this.appRouter.navigateByUrl(item.url ?? '').catch(() => undefined);
    } else if (!this.navigationHref(item)) {
      event.preventDefault();
    }
  }

  onNavigationKeydown(item: ResolvedNavigationItem, event: KeyboardEvent): void {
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
    if (this.openDropdown && target?.closest('.nav-dropdown-wrap') === null) {
      this.openDropdown = null;
    }
    if (this.mobileMenuOpen && target?.closest('.header-navbar') === null) {
      this.mobileMenuOpen = false;
    }
  }

  @HostListener('document:keydown.escape')
  closeDropdownOnEscape(): void {
    this.closeMobileMenu();
  }

  @HostListener('window:resize')
  closeMobileMenuOnDesktop(): void {
    if (window.innerWidth > 768 && this.mobileMenuOpen) this.closeMobileMenu();
  }

  /** Resolves the independent information footer without changing the legacy image footer. */
  private resolveFooterSection(): void {
    const config: TenantFooterSection | undefined =
      this.tenant?.['footer-section'] ?? this.tenant?.['custom-footer-section'];
    this.footerEnabled = config?.enabled === true;
    this.footerStyle = {};
    this.footerTextStyle = {};
    this.footerLogo = { src: '', alt: '', style: {} };
    this.footerLeftText = '';
    this.footerItems = [];
    if (!this.footerEnabled || !config) return;

    this.footerStyle = {
      'background-color': this.styleOr('background-color', config.backgroundColor, '#19006B'),
    };
    this.footerTextStyle = {
      'font-size': this.styleOr('font-size', config.fontSize, '14px'),
    };
    this.footerLogo = {
      src: MybharatThemeComponent.safeImageUrl(config.logo?.src),
      alt: MybharatThemeComponent.safeText(config.logo?.alt),
      style: {
        width: this.styleOr('width', config.logo?.width, '26px'),
        height: this.styleOr('height', config.logo?.height, '14px'),
      },
    };
    this.footerLeftText = MybharatThemeComponent.safeText(config.leftText);
    this.footerItems = Array.isArray(config.items) ? config.items
      .map(item => MybharatThemeComponent.safeText(item))
      .filter(item => !!item) : [];
  }
}
