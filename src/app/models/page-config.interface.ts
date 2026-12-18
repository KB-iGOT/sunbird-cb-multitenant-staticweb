/**
 * Section based page configuration, used by the themes built from the shared
 * components in `src/app/components` (the DPI theme and the ones after it).
 * The default theme keeps using `TenantConfig`.
 *
 * Every block carries an `active` flag; a block is shown unless it is `false`.
 */
import { TenantAppConfig } from './tenant.interface';
import { HelpCenterConfig } from './help-center.interface';

/**
 * What a link does when it is clicked:
 * - 'scroll'   smooth scrolls to the section whose `sectionId` matches
 * - 'navigate' opens `url` in the same tab; a relative url is resolved against the portal url
 * - 'page'     opens a page of this app (e.g. 'helpcenter', 'partner-with-us') in the same tab without
 *              reloading, under the current tenant id; an absolute url is opened as is
 * - 'newTab'   opens `url` in a new tab
 * - 'link'     same as 'newTab' (older configurations)
 * - 'copy'     copies `copyText` (or the label) to the clipboard
 */
export type PageLinkType = 'scroll' | 'navigate' | 'page' | 'home' | 'newTab' | 'link' | 'copy' | 'language' | 'adikarmayogiLanguage';

export interface PageLink {
  label?: string;
  url?: string;
  /** Icon image url shown before the label. */
  icon?: string;
  active?: boolean;
  type?: PageLinkType | string;
  /** 'scroll' only: id of the section to scroll to. */
  sectionId?: string;
  /** 'copy' only: text put on the clipboard. Falls back to the label. */
  copyText?: string;
  /** 'copy' only: label shown for a moment after copying. */
  copiedLabel?: string;
}

export interface PageBadge {
  active?: boolean;
  text?: string;
  backgroundColor?: string;
  textColor?: string;
}

export interface PageLogo {
  active?: boolean;
  image?: string;
  alt?: string;
  link?: string;
  height?: number;
}

export interface PageButton extends PageLink {
  text?: string;
  link?: string;
  backgroundColor?: string;
  textColor?: string;
}

export interface PageHeader {
  active?: boolean;
  sticky?: boolean;
  logo?: PageLogo;
  styleData?: { backgroundColor?: string; textColor?: string };
  navigation?: PageLink[];
  loginButton?: PageButton;
}

/** Fields shared by every entry of `sections`. */
export interface PageSection<D = any, S = any> {
  /** Used as the section element id, so 'scroll' links can target it. */
  sectionId: string;
  /** Picks the component that renders the section. */
  sectionType: string;
  active?: boolean;
  badge?: PageBadge;
  title?: string;
  titleActive?: boolean;
  /** Image (url) shown above the title. */
  titleImage?: string;
  subtitle?: string;
  subtitleActive?: boolean;
  description?: string;
  descriptionActive?: boolean;
  /**
   * Card scrollers (featureCards): when true the cards loop, so the first card
   * follows the last one and the arrows never run out.
   */
  enableRotationalCards?: boolean;
  /** Auto-scrolling strips (logoStrip): wait between two slides, in ms. Numbers or numeric strings. */
  pauseTimeInMS?: number | string;
  /** Auto-scrolling strips (logoStrip): how long one slide takes, in ms. Numbers or numeric strings. */
  slideInMS?: number | string;
  styleData?: S;
  data?: D;
}

export interface PageActiveText {
  active?: boolean;
  text?: string;
}

/* ---------- heroBanner ---------- */

export interface HeroStatistic {
  value: string;
  label: string;
  active?: boolean;
  /**
   * Field of the statistics API response that holds this count, e.g. `karmayogiOnboarded`.
   * Used only when `statisticsApiCall` is true; `value` stays shown when the field is missing.
   */
  apiKey?: string;
  /**
   * True: the API count is shown in units, e.g. 20163142 -> "20 Million+".
   * False or missing: the plain count is shown, e.g. 20163142.
   */
  applyUnits?: boolean;
  /** Units for this statistic only, used when `applyUnits` is true; replaces the section's `statisticsFormat`. */
  format?: StatisticFormat;
}

/** A unit an API count is rounded down to, e.g. `{ "value": 1000000, "label": "Million" }`. */
export interface StatisticUnit {
  /** The count the unit starts at. */
  value: number;
  /** Text after the number, e.g. "Million". */
  label: string;
}

/**
 * How an API count is shown. With `units`, the largest unit the count reaches is used:
 * 20163142 with Million/Thousand units and suffix "+" shows "20 Million+".
 * Without units (or below the smallest unit) the plain count is shown: 20163142.
 */
export interface StatisticFormat {
  units?: StatisticUnit[];
  /** Text after a unit, e.g. "+". Not added to a plain count. */
  suffix?: string;
}

export interface HeroBannerData {
  /** Passed as is to `sb-uic-sliders`. */
  sliderData?: { active?: boolean; styleData?: any; sliders?: any[] };
  statistics?: HeroStatistic[];
  /** When true, the statistics with an `apiKey` take their value from `statisticsApiUrl`. */
  statisticsApiCall?: boolean;
  /**
   * Full url of the statistics JSON, called as is (no base url is added), e.g.
   * `https://igotkarmayogi.gov.in/assets/jsonfiles/configurations.json`. No call is made without it.
   */
  statisticsApiUrl?: string;
  /** Units for the statistics with `applyUnits: true`; a statistic can replace it with its own `format`. */
  statisticsFormat?: StatisticFormat;
}

export interface HeroBannerStyle {
  backgroundColor?: string;
  textColor?: string;
  /** 'wave' draws a wave at the bottom of the banner. */
  bottomShape?: string;
  bottomShapeColor?: string;
}

/* ---------- imageCollageWithText ---------- */

export interface CollageImage {
  active?: boolean;
  url: string;
  alt?: string;
  caption?: string;
  shape?: 'circle' | string;
  position?: 'left' | 'center' | 'right' | string;
}

export interface ImageCollageData {
  paragraphs?: PageActiveText[];
  highlightText?: PageActiveText;
  images?: CollageImage[];
  ctaText?: string;
  /** Icon image url shown after the call to action text. */
  ctaIcon?: string;
  activeCTAlink?: boolean;
  ctaLink?: string;
}

export interface ImageCollageStyle {
  backgroundColor?: string;
  textColor?: string;
  /** Side of the collage. Defaults to 'left'. */
  imagePosition?: 'left' | 'right';
}

/* ---------- orbitCarousel ---------- */

export interface OrbitItem {
  active?: boolean;
  /** Icon image url; turned white while the item is selected. */
  icon?: string;
  label?: string;
  title?: string;
  description?: string;
}

export interface OrbitCarouselData {
  centerImage?: { active?: boolean; image?: string; alt?: string };
  sliderConfig?: { showNavs?: boolean; showDots?: boolean };
  items?: OrbitItem[];
}

export interface OrbitCarouselStyle {
  backgroundColor?: string;
  orbitColor?: string;
  orbitLineColor?: string;
  activeItemColor?: string;
  autoPlay?: boolean;
  autoPlayInterval?: number;
}

/* ---------- stepTimeline ---------- */

export interface TimelineStep {
  active?: boolean;
  stepLabel?: string;
  /** Icon image url; drawn in white on the dark step circle. */
  icon?: string;
  title?: string;
  subtitle?: string;
  points?: PageActiveText[];
}

export interface StepTimelineData {
  steps?: TimelineStep[];
}

export interface StepTimelineStyle {
  backgroundColor?: string;
  connectorColor?: string;
  stepLabelColor?: string;
  cardBackgroundColor?: string;
}

/* ---------- featureCards ---------- */

export interface FeatureCard {
  active?: boolean;
  title?: string;
  /** Icon image url. */
  icon?: string;
  /** Image url; used instead of `icon` when both are set. */
  image?: string;
  description?: string;
  link?: string;
  linkType?: string;
}

export interface FeatureCardsData {
  cards?: FeatureCard[];
}

export interface FeatureCardsStyle {
  backgroundColor?: string;
  cardBackgroundColor?: string;
  columns?: number;
  responsiveColumns?: number;
}

/* ---------- testimonialCarousel ---------- */

export interface Testimonial {
  active?: boolean;
  text?: string;
  name?: string;
  initials?: string;
  designation?: string;
  country?: string;
  image?: string;
  avatarColor?: string;
  avatarTextColor?: string;
}

export interface TestimonialCarouselData {
  sliderConfig?: {
    showNavs?: boolean;
    showDots?: boolean;
    showProgressBar?: boolean;
    autoPlay?: boolean;
    autoPlayInterval?: number;
  };
  items?: Testimonial[];
}

export interface TestimonialCarouselStyle {
  backgroundColor?: string;
  cardBackgroundColor?: string;
  itemsPerPage?: number;
  responsiveItemsPerPage?: number;
  layout?: string;
}

/* ---------- logoStrip ---------- */

export interface StripLogo {
  active?: boolean;
  name?: string;
  image: string;
  alt?: string;
  url?: string;
  type?: string;
}

export interface LogoStripData {
  logos?: StripLogo[];
}

export interface LogoStripStyle {
  backgroundColor?: string;
  logoHeight?: number;
  grayscale?: boolean;
  /** Not used any more: the logos always scroll left one at a time in a loop. Kept so old configs still type-check. */
  scrolling?: boolean;
}

/* ---------- footer ---------- */

export interface PageFooter {
  active?: boolean;
  logo?: PageLogo;
  /** Image strip, same settings as the default theme footer image. */
  image?: {
    active?: boolean;
    image?: string;
    alt?: string;
    height?: number;
    fit?: 'fill' | 'contain' | 'cover';
    align?: 'left' | 'center' | 'right';
  };
  styleData?: { backgroundColor?: string; textColor?: string; dividerColor?: string };
  links?: PageLink[];
  socialLinks?: PageLink[];
  contact?: { active?: boolean; phone?: string; email?: string; address?: string };
  copyright?: PageActiveText;
}

/* ---------- page ---------- */

export interface PageTheme {
  /** CSS class of the colour theme. */
  themeName?: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  highlightColor?: string;
  backgroundColor?: string;
  altBackgroundColor?: string;
  textColor?: string;
  headingColor?: string;
  fontFamily?: string;
}

export interface PageConfig {
  id?: string;
  name?: string;
  /** Layout theme rendered by ThemeHostComponent, e.g. 'dpi'. */
  themeName?: string;
  appConfig?: Partial<TenantAppConfig>;
  telemetryConfig?: any;
  theme?: PageTheme;
  branding?: {
    logo?: string;
    logoWhite?: string;
    favicon?: string;
    companyName?: string;
  };
  header?: PageHeader;
  sections?: PageSection[];
  footer?: PageFooter;
  jagochatbot?: any;
  /** Page opened at `/helpcenter`. */
  helpCenter?: HelpCenterConfig;
}
