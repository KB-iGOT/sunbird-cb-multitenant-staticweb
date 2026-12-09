export interface TenantAppConfig {
  contentBucket: string;
  contentHost: string;
  baseUrl: string;
  portalURL: string;
  customPortalURL: string;
  learnerPortalURL: string;
  telmetryUrl: string;
}

export interface TenantTheme {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
}

export interface TenantBranding {
  logo: string;
  favicon: string;
  companyName: string;
  /** Optional width of the complete landing-page header, for example `80%` or `1200px`. */
  headerWidth?: string;
  /** Optional horizontal padding of the complete header, for example `24px`. */
  headerPaddingHorizontal?: string;
  /** Optional vertical padding of the complete header, for example `12px`. */
  headerPaddingVertical?: string;
  height?: string;
  width?: string;
}

/**
 * What a navigation item does when it is clicked:
 * - 'link'     opens `url`, in a new tab unless `newTab` is false
 * - 'scroll'   smooth scrolls to the section named by `sectionId`
 * - 'copy'     copies `copyText` (or the label) to the clipboard
 * - 'language' renders the language picker instead of a link
 */
export type TenantNavigationType = 'link' | 'scroll' | 'copy' | 'language';

export interface TenantNavigation {
  label: string;
  /** Material icon name shown before the label. */
  icon?: string;
  /**
   * Show/hide the item. Defaults to true. The form configuration has used
   * `active`, `enable` and `enabled` for this flag, all three are honoured.
   */
  active?: boolean;
  enable?: boolean;
  enabled?: boolean;
  /** Defaults to 'language' for a "Language" label and to 'link' otherwise. */
  type?: TenantNavigationType;
  /**
   * 'link': url to open. For the other types it is the fallback of the field
   * they use, so a configuration that only carries a url keeps working.
   */
  url?: string;
  /** 'link' only: open the url in a new tab. Defaults to true. */
  newTab?: boolean;
  /**
   * 'scroll' only: id of the section to scroll to, with or without a leading '#'.
   * Falls back to `url`. The landing page exposes 'hero', 'photoGallery',
   * 'trainingPrograms', 'internationalTraining', 'partners', 'showcasedCourses'
   * and 'footer'.
   */
  sectionId?: string;
  /** 'copy' only: text put on the clipboard. Falls back to the label, then to `url`. */
  copyText?: string;
  /** 'copy' only: label shown for a moment after copying. Defaults to 'Copied!'. */
  copiedLabel?: string;
}

/** `TenantNavigation` after defaults are applied, ready for the template. */
export interface ResolvedNavItem {
  label: string;
  icon: string;
  type: TenantNavigationType;
  url: string;
  newTab: boolean;
  sectionId: string;
  copyText: string;
  copiedLabel: string;
}

export type TenantCustomNavigationType = 'scroll' | 'internal' | 'external' | 'dropdown' | 'login';

export interface TenantCustomNavigationStyle {
  backgroundColor?: string;
  textColor?: string;
  fontSize?: string;
  fontWeight?: string | number;
  borderColor?: string;
  borderWidth?: string;
  borderRadius?: string;
  width?: string;
  height?: string;
  padding?: string;
}

export interface TenantCustomNavigation {
  label: string;
  icon?: string;
  active?: boolean;
  type: TenantCustomNavigationType;
  url?: string;
  sectionId?: string;
  newTab?: boolean;
  style?: TenantCustomNavigationStyle;
  children?: TenantCustomNavigation[];
}

export interface TenantCustomHeaderResponsive {
  height?: string;
  width?: string;
  maxWidth?: string;
  paddingHorizontal?: string;
  paddingVertical?: string;
  navigationButtonSpacing?: string;
  navigationAlignment?: 'left' | 'center' | 'right' | 'start' | 'end';
  dropdownWidth?: string;
  itemWidth?: string;
  itemHeight?: string;
  itemPadding?: string;
}

export interface TenantCustomHeaderNavbar {
  active?: boolean;
  height?: string;
  width?: string;
  maxWidth?: string;
  backgroundColor?: string;
  paddingHorizontal?: string;
  paddingVertical?: string;
  navigationButtonSpacing?: string;
  navigationAlignment?: 'left' | 'center' | 'right' | 'start' | 'end';
  borderRadius?: string;
  dropdownWidth?: string;
  dropdownBackgroundColor?: string;
  dropdownItemSpacing?: string;
  dropdownBorderRadius?: string;
  responsive?: TenantCustomHeaderResponsive;
}

export interface TenantResponsiveBanners {
  xs?: string;
  s?: string;
  xl?: string;
  xxl?: string;
  /** Older slider configurations may also provide these two sizes. */
  m?: string;
  l?: string;
}

export interface TenantCustomHeroTextStyle {
  fontFamily?: string;
  fontSize?: string;
  textColor?: string;
  fontWeight?: string | number;
  fontStyle?: string;
  lineHeight?: string | number;
  letterSpacing?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  margin?: string;
}

export interface TenantCustomHeroText {
  active?: boolean;
  text?: string;
  style?: TenantCustomHeroTextStyle;
  responsive?: TenantCustomHeroTextStyle;
}

export interface TenantCustomHeroAccent {
  active?: boolean;
  width?: string;
  height?: string;
  backgroundColor?: string;
  margin?: string;
}

export interface TenantCustomHeroSlide {
  active?: boolean;
  banners?: TenantResponsiveBanners;
  alt?: string;
  redirectUrl?: string;
  queryParams?: { [key: string]: string | number | boolean };
  title?: string;
}

export type TenantCustomHeroImageAlignment = 'left' | 'center' | 'right';
export type TenantCustomHeroCarouselShape = 'default' | 'rounded' | 'square' | 'oval' | 'custom';

/** Deliberately small image contract; layout details stay in the component stylesheet. */
export interface TenantCustomHeroImage {
  active?: boolean;
  url?: string;
  alt?: string;
  width?: string;
  height?: string;
  alignment?: TenantCustomHeroImageAlignment;
}

export interface TenantCustomHeroStatisticTextStyle {
  fontSize?: string;
  textColor?: string;
  textAlignment?: 'left' | 'center' | 'right';
  fontWeight?: string | number;
}

export interface TenantCustomHeroStatisticText {
  text?: string;
  style?: TenantCustomHeroStatisticTextStyle;
}

export interface TenantCustomHeroStatistic {
  active?: boolean;
  icon?: string;
  iconAlt?: string;
  title?: TenantCustomHeroStatisticText;
  description?: TenantCustomHeroStatisticText;
}

export interface TenantYouthRegistrationImage {
  url?: string;
  alt?: string;
}

export interface TenantYouthRegistrationImages {
  active?: boolean;
  images?: Array<string | TenantYouthRegistrationImage> |
    { [key: string]: string | TenantYouthRegistrationImage };
  /** Text shown in the final overlapping circle. */
  text?: string;
  /** Older alias retained for backward compatibility. */
  badgeText?: string;
}

export interface TenantCustomHeroSection {
  active?: boolean;
  styleData?: any;
  content?: {
    topAccent?: TenantCustomHeroAccent;
    tagline?: TenantCustomHeroText;
    heading?: TenantCustomHeroText;
    subheading?: TenantCustomHeroText;
    description?: TenantCustomHeroText;
    bottomAccent?: TenantCustomHeroAccent;
    registrationCard?: {
      active?: boolean;
      icon?: string;
      iconAlt?: string;
      text?: TenantCustomHeroText;
      image?: TenantCustomHeroImage;
      /** Optional overlapping youth avatars. When valid, these replace the legacy image. */
      'youth-register-images'?: TenantYouthRegistrationImages;
    };
  };
  sliderData?: {
    active?: boolean;
    styleData?: {
      shape?: TenantCustomHeroCarouselShape;
      [key: string]: unknown;
    };
    indicators?: any;
    sliders?: TenantCustomHeroSlide[];
    decorativeImages?: {
      upperLeft?: string;
      upperRight?: string;
      lowerRight?: string;
    };
  };
  statistics?: {
    active?: boolean;
    backgroundColor?: string;
    items?: TenantCustomHeroStatistic[];
  };
  marquee?: {
    active?: boolean;
    styleData?: any;
    items?: Array<{ active?: boolean; text?: string }>;
  };
}

export interface ResolvedCustomHeroText {
  active: boolean;
  text: string;
  style: { [key: string]: string };
}

export interface ResolvedCustomHeroSlide extends TenantCustomHeroSlide {
  banners: Required<Pick<TenantResponsiveBanners, 'xs' | 's' | 'xl' | 'xxl'>>;
}

/** Common typography shared by every information item in the volunteer section. */
export interface TenantVolunteerInformationTextStyle {
  fontFamily?: string;
  fontSize?: string;
  color?: string;
  fontWeight?: string | number;
}

export interface TenantVolunteerInformationSection {
  enabled?: boolean;
  /** Optional section width. Defaults to 95% and remains centered. */
  width?: string;
  /** Shared by highlighted title text, the vertical title rule and item separators. */
  accentColor?: string;
  heading?: string;
  title?: {
    highlight?: string;
    text?: string;
    subText?: string;
  };
  titleStyle?: TenantVolunteerInformationTextStyle;
  descriptionStyle?: TenantVolunteerInformationTextStyle;
  items?: Array<{
    icon?: string;
    title?: string;
    description?: string;
  }>;
  image?: {
    src?: string;
    height?: string;
    width?: string;
  };
}

export interface ResolvedCustomNavItem extends TenantCustomNavigation {
  styleMap: { [key: string]: string };
  children: ResolvedCustomNavItem[];
}

export interface TenantFeature {
  title: string;
  description: string;
  icon: string;
}

export interface TenantStatistic {
  value: string;
  label: string;
}

export interface TenantStatisticTextStyle {
  fontSize?: string;
  textColor?: string;
  alignment?: 'left' | 'center' | 'right';
}

export type TenantStatisticStripAlignment = 'left' | 'center' | 'right';

export interface TenantTitleAccent {
  /** Show/hide the accent image next to the section title. Defaults to true. */
  active?: boolean;
  /** Accent image url. Falls back to the bundled tricolor asset for the chosen position/rotation. */
  image?: string;
  /** Accent placement relative to the title. Defaults to 'left'. */
  position?: 'left' | 'top';
  /**
   * Rotates the accent image by 90deg, so a horizontal image can be used as a
   * vertical bar for `position: left` (and a vertical one as a top bar).
   */
  rotate?: boolean;
  /** Bar length in px along the title - height for 'left', width for 'top'. Defaults to 96. */
  length?: number;
  /** Bar thickness in px. Defaults to 12. */
  thickness?: number;
}

/** `TenantTitleAccent` after defaults are applied, ready for the template. */
export interface ResolvedTitleAccent {
  active: boolean;
  image: string;
  position: 'left' | 'top';
  rotate: boolean;
  /** Size of the accent box */
  barStyle: { [key: string]: string };
  /** Size of the image inside the box - axes swapped when rotated */
  imageStyle: { [key: string]: string };
}

export interface TenantImage {
  url: string;
  alt: string;
  caption: string;
}

export interface TenantLoginButton {
  text?: string;
  link?: string;
  /** Button background. Falls back to the theme colour. */
  backgroundColor?: string;
  /** Button label colour. Falls back to the theme colour. */
  textColor?: string;
}

export interface TenantGalleryDecoration {
  /** Show/hide the dotted pattern and the tinted circle behind the gallery. Defaults to true. */
  active?: boolean;
  /** Dotted pattern image url. Defaults to the bundled gallery-dots.svg, hidden when set to ''. */
  patternImage?: string;
  /** Fill of the circle behind the gallery. Defaults to #039349. */
  circleColor?: string;
  /** Opacity (0-1) of that circle. Defaults to 0.0994. */
  circleOpacity?: number;
}

/** `TenantGalleryDecoration` after defaults are applied, ready for the template. */
export interface ResolvedGalleryDecoration {
  active: boolean;
  patternImage: string;
  circleStyle: { [key: string]: string };
}

export interface TenantPhotoGallery {
  title: string;
  titleAccent?: TenantTitleAccent;
  description: string;
  images: TenantImage[];
  decoration?: TenantGalleryDecoration;
}

export interface TenantProgram {
  icon: string;
  title: string;
  description: string;
  features: string[];
}

export interface TenantTrainingPrograms {
  title: string;
  titleAccent?: TenantTitleAccent;
  subtitle: string;
  programs: TenantProgram[];
}

export interface TenantCountry {
  name: string;
  count: string;
  color: string;
}

export interface TenantInternationalTraining {
  title: string;
  titleAccent?: TenantTitleAccent;
  countries: TenantCountry[];
  mapImage: string;
}

export interface TenantPartnerLogo {
  name: string;
  logo: string;
}

export interface TenantPartners {
  title: string;
  titleAccent?: TenantTitleAccent;
  logos: TenantPartnerLogo[];
}

export interface TenantCourse {
  title: string;
  description: string;
  image: string;
}

export interface TenantShowcasedCourses {
  title: string;
  titleAccent?: TenantTitleAccent;
  courses: TenantCourse[];
}

export interface TenantFooter {
  /** Show/hide the footer image. Defaults to true when a footer block is configured. */
  active?: boolean;
  /** Footer image url - nothing is rendered while this is empty. */
  image?: string;
  /** Alt text for the footer image. */
  alt?: string;
  /**
   * Footer height in px. Without it the image keeps its own aspect ratio, so a
   * wide strip grows as tall as (page width / image ratio).
   */
  height?: number;
  /**
   * How the image fills the footer box once a height is set:
   * 'contain' (default) shows all of it, 'fill' stretches it edge to edge,
   * 'cover' fills the box and crops the overflow.
   */
  fit?: 'contain' | 'fill' | 'cover';
  /** Horizontal alignment inside the footer when the image is narrower than the page. Defaults to 'center'. */
  align?: 'left' | 'center' | 'right';
}

/** Compact API contract for the independent footer information strip. */
export interface TenantCustomFooterSection {
  enabled?: boolean;
  backgroundColor?: string;
  fontSize?: string;
  logo?: {
    src?: string;
    alt?: string;
    width?: string;
    height?: string;
  };
  leftText?: string;
  items?: string[];
}

export interface TenantContent {
  title: string;
  subtitle: string;
  heroImage: string;
  description: string;
  ctaButton: string;
  features: TenantFeature[];
  statistics: TenantStatistic[];
  /** Style of the statistic value/title. The API field name is kept as configured. */
  volunteeer_strip_title?: TenantStatisticTextStyle;
  /** Style of the statistic label/text. */
  volunteer_strip_text?: TenantStatisticTextStyle;
  /** Horizontal position of the complete statistics strip. Defaults to center. */
  volunteer_strip_alignment?: TenantStatisticStripAlignment;
  loginButton?: TenantLoginButton;
  /** Default accent for every section title, overridable per section. */
  titleAccent?: TenantTitleAccent;
  photoGallery?: TenantPhotoGallery;
  trainingPrograms?: TenantTrainingPrograms;
  internationalTraining?: TenantInternationalTraining;
  partners?: TenantPartners;
  showcasedCourses?: any;
  /** Optional API-driven course strips rendered independently of showcasedCourses. */
  'custom-showcasedCourses'?: TenantCustomShowcasedCourses;
  footer?: TenantFooter;
}

export interface TenantCustomShowcasedCourseStyle {
  height?: string;
  width?: string;
  backgroundColor?: string;
  titleColor?: string;
  titleFontSize?: string;
  titleFontWeight?: string | number;
  titleUnderlineColor?: string;
  /** Optional description colour; all other description styling is component-owned. */
  descriptionTextColor?: string;
  /** Defaults to the rendered title width; accepts CSS widths such as `48px` or `60%`. */
  titleUnderlineWidth?: string;
}

export interface TenantCustomShowcasedCourseStrip {
  active?: boolean;
  key: string;
  sectionId: string;
  title: string;
  /** Optional copy rendered below this strip's heading. */
  description?: string;
  styleData?: TenantCustomShowcasedCourseStyle;
  /** Also accepted here for compatibility with flat Form API strip schemas. */
  titleUnderlineWidth?: string;
  [key: string]: any;
}

export interface TenantCustomShowcasedCourses {
  active?: boolean;
  stripWidgetData?: {
    strips?: TenantCustomShowcasedCourseStrip[];
    [key: string]: any;
  };
}

export interface ResolvedCustomShowcasedCourseStrip {
  key: string;
  sectionId: string;
  title: string;
  description: string;
  style: { [key: string]: string };
  widgetData: { [key: string]: any; strips: TenantCustomShowcasedCourseStrip[] };
}

export interface TenantContact {
  phone: string;
  email: string;
  address: string;
}

export interface TenantConfig {
  id: string;
  name: string;
  appConfig?: Partial<TenantAppConfig>;
  theme: TenantTheme;
  branding: TenantBranding;
  navigation: TenantNavigation[];
  /** Optional header-only navigation; the existing hero `navigation` remains independent. */
  'custom-header-navbar'?: TenantCustomHeaderNavbar;
  'custom-navigation'?: TenantCustomNavigation[];
  /** Optional replacement for the legacy hero. It is used only when explicitly active. */
  'custom-hero-section'?: TenantCustomHeroSection;
  /** Optional vision/strategy section. It is rendered only when explicitly enabled. */
  'volunteer-information'?: TenantVolunteerInformationSection;
  content: TenantContent;
  contact: TenantContact;
  /** Footer block as stored by the form (`content.footer` is also supported). */
  footer?: TenantFooter;
  /** Independent textual footer strip, rendered only when explicitly enabled. */
  'custom-footer-section'?: TenantCustomFooterSection;
}
