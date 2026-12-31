export interface TenantAppConfig {
  contentBucket: string;
  contentHost: string;
  baseUrl: string;
  portalURL: string;
  externalPortalURL: string;
  learnerPortalURL: string;
  telmetryUrl: string;
}

export interface TenantTheme {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  /** Colour class of the page; also selects the landing page theme when the root `themeName` is missing. */
  themeName?: string;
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
 * - 'adikarmayogiLanguage' renders the Adi Karmayogi translation language select
 */
export type TenantNavigationType = 'link' | 'scroll' | 'copy' | 'language' | 'adikarmayogiLanguage';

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

export type TenantNavigationItemType = 'scroll' | 'internal' | 'external' | 'dropdown' | 'login';

export interface TenantNavigationItemStyle {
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

export interface TenantNavigationItem {
  label: string;
  icon?: string;
  active?: boolean;
  type: TenantNavigationItemType;
  url?: string;
  sectionId?: string;
  newTab?: boolean;
  style?: TenantNavigationItemStyle;
  children?: TenantNavigationItem[];
}

export interface TenantHeaderNavbar {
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
}

/** Common style for every navigation button and dropdown child except Login. */
export type TenantNavigationButtonStyle =
  Pick<TenantNavigationItemStyle, 'backgroundColor' | 'textColor' | 'fontSize' | 'fontWeight' | 'padding'>;

/**
 * Object form of `navigation`, used by the MyBharat header. The array form is the
 * existing navigation of the other themes and keeps its meaning there.
 */
export interface TenantNavigationSection {
  active?: boolean;
  alignment?: 'left' | 'center' | 'right' | 'start' | 'end';
  buttonSpacing?: string;
  buttonStyle?: TenantNavigationButtonStyle;
  loginStyle?: TenantNavigationItemStyle;
  dropdown?: { width?: string; backgroundColor?: string; itemSpacing?: string; borderRadius?: string };
  items?: TenantNavigationItem[];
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

export interface TenantHeroTextStyle {
  fontFamily?: string;
  fontSize?: string;
  textColor?: string;
  fontWeight?: string | number;
  fontStyle?: string;
  lineHeight?: string | number;
  letterSpacing?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  margin?: string;
  /** Gradient text fill; used by the heading. */
  backgroundGradient?: string;
}

/** A plain string is shorthand for `{ text }` with the stylesheet defaults. */
export interface TenantHeroText {
  active?: boolean;
  text?: string;
  style?: TenantHeroTextStyle;
  responsive?: TenantHeroTextStyle;
}

export interface TenantHeroAccent {
  active?: boolean;
  width?: string;
  height?: string;
  backgroundColor?: string;
  margin?: string;
}

export interface TenantHeroSlide {
  active?: boolean;
  /** One image for every breakpoint; `banners` entries override it per breakpoint. */
  image?: string;
  banners?: TenantResponsiveBanners;
  alt?: string;
  redirectUrl?: string;
  queryParams?: { [key: string]: string | number | boolean };
  title?: string;
}

export type TenantHeroImageAlignment = 'left' | 'center' | 'right';
export type TenantHeroCarouselShape = 'default' | 'rounded' | 'square' | 'oval' | 'custom';

/** Deliberately small image contract; layout details stay in the component stylesheet. */
export interface TenantHeroImage {
  active?: boolean;
  url?: string;
  alt?: string;
  width?: string;
  height?: string;
  alignment?: TenantHeroImageAlignment;
}

export interface TenantHeroStatisticTextStyle {
  fontFamily?: string;
  fontSize?: string;
  textColor?: string;
  textAlign?: 'left' | 'center' | 'right';
  /** @deprecated Former name of `textAlign`. */
  textAlignment?: 'left' | 'center' | 'right';
  fontWeight?: string | number;
}

export interface TenantHeroStatisticText {
  text?: string;
  /** Overrides the section's common `titleStyle`/`descriptionStyle` for this item only. */
  style?: TenantHeroStatisticTextStyle;
}

export interface TenantHeroStatistic {
  active?: boolean;
  icon?: string;
  iconAlt?: string;
  title?: string | TenantHeroStatisticText;
  description?: string | TenantHeroStatisticText;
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

export interface TenantHeroSection {
  active?: boolean;
  styleData?: any;
  content?: {
    topAccent?: TenantHeroAccent;
    tagline?: string | TenantHeroText;
    heading?: string | TenantHeroText;
    subheading?: string | TenantHeroText;
    description?: string | TenantHeroText;
    /** Common style for the description and subheading; each block's own `style` overrides it. */
    bodyStyle?: TenantHeroTextStyle;
    bottomAccent?: TenantHeroAccent;
    registrationCard?: {
      active?: boolean;
      icon?: string;
      iconAlt?: string;
      text?: string | TenantHeroText;
      image?: TenantHeroImage;
      /** Optional overlapping youth avatars. When valid, these replace the legacy image. */
      'youth-register-images'?: TenantYouthRegistrationImages;
    };
  };
  sliderData?: {
    active?: boolean;
    styleData?: {
      shape?: TenantHeroCarouselShape;
      [key: string]: unknown;
    };
    indicators?: any;
    sliders?: TenantHeroSlide[];
    decorativeImages?: {
      upperLeft?: string;
      upperRight?: string;
      lowerRight?: string;
    };
  };
  statistics?: {
    active?: boolean;
    backgroundColor?: string;
    /** Common typography for every item; an item's own `style` overrides it. */
    titleStyle?: TenantHeroStatisticTextStyle;
    descriptionStyle?: TenantHeroStatisticTextStyle;
    items?: TenantHeroStatistic[];
  };
  marquee?: {
    active?: boolean;
    styleData?: any;
    items?: Array<string | { active?: boolean; text?: string }>;
  };
}

export interface ResolvedHeroText {
  active: boolean;
  text: string;
  style: { [key: string]: string };
}

export interface ResolvedHeroSlide extends TenantHeroSlide {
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

export interface ResolvedNavigationItem extends TenantNavigationItem {
  styleMap: { [key: string]: string };
  children: ResolvedNavigationItem[];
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
export interface TenantFooterSection {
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
  /**
   * The default themes use `stripWidgetData`; the MY Bharat theme uses the
   * `TenantShowcasedCourseSection` form with a top-level `strips` array.
   *
   * `courseRedirectUrl` (default theme only, optional): url a course card opens, either absolute
   * http(s) or relative to the portal url. `{identifier}` is replaced by the course identifier, e.g.
   * `/public/toc/{identifier}/overview`. When missing or invalid the default course page opens.
   */
  showcasedCourses?: any;
  /** @deprecated Former name of the MY Bharat `showcasedCourses`, read when that has no `strips`. */
  'custom-showcasedCourses'?: TenantShowcasedCourseSection;
  footer?: TenantFooter;
}

export interface TenantShowcasedCourseStyle {
  height?: string;
  width?: string;
  backgroundColor?: string;
  titleColor?: string;
  titleFontSize?: string;
  titleFontWeight?: string | number;
  titleUnderlineColor?: string;
  descriptionColor?: string;
  /** @deprecated Former name of `descriptionColor`. */
  descriptionTextColor?: string;
  descriptionFontSize?: string;
  descriptionFontWeight?: string | number;
  descriptionTextAlignment?: 'left' | 'center' | 'right' | 'justify';
  /** Defaults to the rendered title width; accepts CSS widths such as `48px` or `60%`. */
  titleUnderlineWidth?: string;
}

export interface TenantShowcasedCourseStrip {
  active?: boolean;
  key: string;
  sectionId: string;
  title: string;
  /** Optional copy rendered below this strip's heading. */
  description?: string;
  styleData?: TenantShowcasedCourseStyle;
  /** Also accepted here for compatibility with flat Form API strip schemas. */
  titleUnderlineWidth?: string;
  [key: string]: any;
}

export interface TenantShowcasedCourseSection {
  active?: boolean;
  /** Common style of every strip; a strip's own `styleData` overrides it. */
  styleData?: TenantShowcasedCourseStyle;
  /** MY Bharat form (`content.showcasedCourses`). */
  strips?: TenantShowcasedCourseStrip[];
  /** Former form (`content['custom-showcasedCourses']`). */
  stripWidgetData?: {
    strips?: TenantShowcasedCourseStrip[];
    [key: string]: any;
  };
}

export interface ResolvedShowcasedCourseStrip {
  key: string;
  sectionId: string;
  title: string;
  description: string;
  style: { [key: string]: string };
  widgetData: { [key: string]: any; strips: TenantShowcasedCourseStrip[] };
}

export interface TenantContact {
  phone: string;
  email: string;
  address: string;
}

/** `jagochatbot` block of the form configuration. */
export interface TenantJagoChatbot {
  /**
   * Shows the Jago chatbot on the landing page. The form stores it as a string
   * ("true" / "false"); a boolean is accepted too. Defaults to false.
   */
  enabled?: boolean | string;
  /** Chat backend api key. Falls back to the environment (`chatbotApiKey`). */
  apiKey?: string;
  /** Chat backend base url. Falls back to the environment (`chatbotApiUrl`). */
  apiUrl?: string;
}

/** `TenantJagoChatbot` after defaults are applied. */
export interface ResolvedJagoChatbot {
  enabled: boolean;
  apiKey: string;
  apiUrl: string;
}

/** One line of the partner-with-us card. */
export interface TenantPartnerWithUsLine {
  text: string;
  /** Css class(es) added to the line. Empty or missing adds none. */
  class?: string;
}

/** `partnerWithUs` block of the form configuration, rendered by the partner-with-us page. */
export interface TenantPartnerWithUs {
  /** Card heading. The form stores it as `tittle`; `title` is accepted too. */
  tittle?: string;
  title?: string;
  /**
   * Card text, one line per entry, each with an optional css class.
   * Plain strings are accepted too. Entries without text are skipped.
   */
  description?: (TenantPartnerWithUsLine | string)[];
  /** Url of the pattern image shown faded behind the page. No pattern when missing. */
  backgroundClip?: string;
  /**
   * Url of the icon at the top of the card, shown white on the round badge.
   * A built-in envelope when missing.
   */
  emailIcon?: string;
  /** Snackbar message shown when the email of the card is copied. Default 'Email ID copied'. */
  emailCopiedMessage?: string;
  /** Tooltip and screen-reader label of the email copy button. Default 'Copy email ID'. */
  copyEmailLabel?: string;
}

export interface TenantConfig {
  id: string;
  name: string;
  /** Landing page theme name from the api. A missing or unknown name loads the default theme. */
  themeName?: string;
  appConfig?: Partial<TenantAppConfig>;
  theme: TenantTheme;
  branding: TenantBranding;
  /** An array for the default themes; an object (`TenantNavigationSection`) for the MyBharat header. */
  navigation: TenantNavigation[] | TenantNavigationSection;
  /** Optional header-only navigation; the existing hero `navigation` remains independent. */
  /** Header container and brand section of the MyBharat header. */
  'header-navbar'?: TenantHeaderNavbar;
  /** @deprecated Former name of `header-navbar`, read only when `header-navbar` is absent. */
  'custom-header-navbar'?: TenantHeaderNavbar;
  /** @deprecated Former array form of `navigation.items`, read only when `navigation` is not an object. */
  'custom-navigation'?: TenantNavigationItem[];
  /** Optional replacement for the legacy hero. It is used only when explicitly active. */
  'hero-section'?: TenantHeroSection;
  /** @deprecated Former name of `hero-section`, still read when `hero-section` is absent. */
  'custom-hero-section'?: TenantHeroSection;
  /** Optional vision/strategy section. It is rendered only when explicitly enabled. */
  'volunteer-information'?: TenantVolunteerInformationSection;
  content: TenantContent;
  contact: TenantContact;
  /** Footer block as stored by the form (`content.footer` is also supported). */
  footer?: TenantFooter;
  /** Jago chatbot settings. The chatbot is hidden when this is missing or not enabled. */
  jagochatbot?: TenantJagoChatbot;
  /** Content of the partner-with-us page. */
  partnerWithUs?: TenantPartnerWithUs;
  /** Independent textual footer strip, rendered only when explicitly enabled. */
  'footer-section'?: TenantFooterSection;
  /** @deprecated Former name of `footer-section`, read when `footer-section` is absent. */
  'custom-footer-section'?: TenantFooterSection;
}
