/**
 * Configuration of the stand alone pages a theme can open in place of its
 * sections (`helpCenter` and `partnerWithUs` in the page configuration).
 *
 * Every block carries an `active` flag; a block is shown unless it is `false`.
 */

/** Pages that can be opened with a 'page' link, e.g. `/helpcenter`. */
export const PAGE_ROUTES = ['helpcenter', 'partner-with-us'] as const;
export type PageRoute = typeof PAGE_ROUTES[number];

export function isPageRoute(segment: string | null | undefined): segment is PageRoute {
  return !!segment && (PAGE_ROUTES as readonly string[]).includes(segment);
}

export interface Activatable {
  active?: boolean;
}

export interface HelpTab extends Activatable {
  id: string;
  label?: string;
  icon?: string;
}

export interface HelpCategory extends Activatable {
  id: string;
  label?: string;
}

export interface HelpEmptyState extends Activatable {
  title?: string;
  description?: string;
}

export interface HelpBadge extends Activatable {
  text?: string;
  icon?: string;
}

export interface HelpSidebar extends Activatable {
  title?: string;
  allIcon?: string;
  categoryIcon?: string;
  showCount?: boolean;
}

export interface HelpItem extends Activatable {
  id: string;
  category?: string;
  title?: string;
  titleHindi?: string;
  description?: string;
  date?: string;
  thumbnail?: string;
  youtubeUrl?: string;
  pdfUrl?: string;
  question?: string;
  /** FAQ answer, HTML. */
  answer?: string;
}

/** Shared shape of `videoTutorials`, `howToGuides` and `faqs`. */
export interface HelpContentSection extends Activatable {
  title?: string;
  icon?: string;
  /** e.g. "{count} videos" */
  countLabel?: string;
  defaultOpen?: boolean;
  openIcon?: string;
  closedIcon?: string;
  hideWhenEmpty?: boolean;
  sidebar?: HelpSidebar;
  emptyState?: HelpEmptyState;
  badge?: HelpBadge;
  /** Categories per role tab id. */
  categoriesMap?: Record<string, HelpCategory[]>;
  /** Items per role tab id. */
  itemsMap?: Record<string, HelpItem[]>;
  /* videos */
  playIcon?: string;
  dateIcon?: string;
  /* guides */
  showSubtitle?: boolean;
  showDescription?: boolean;
  /* faqs */
  expandedIcon?: string;
  collapsedIcon?: string;
  showTag?: boolean;
  allowMultipleOpen?: boolean;
}

export interface HelpCenterStyle {
  primaryColor?: string;
  primaryLightColor?: string;
  primarySubtleColor?: string;
  secondaryColor?: string;
  pageBackgroundColor?: string;
  supportBackgroundColor?: string;
  callCardBackground?: string;
  textColor?: string;
  fontFamily?: string;
}

export interface HelpCenterHero extends Activatable {
  title?: string;
  subtitle?: string;
  backgroundImage?: string;
  backgroundColor?: string;
  textColor?: string;
  showBlobs?: boolean;
  search?: Activatable & {
    placeholder?: string;
    icon?: string;
    clearIcon?: string;
    clearLabel?: string;
  };
}

export interface StateAdmin extends Activatable {
  name?: string;
  designation?: string;
  email?: string;
  mobile?: string;
}

export interface StateContact extends Activatable {
  region?: string;
  admins?: StateAdmin[];
}

export interface HelpDeskContact extends Activatable {
  type?: string;
  label?: string;
  icon?: string;
  contactLabel?: string;
  contactValue?: string;
  clickEnabled?: boolean;
  copyEnabled?: boolean;
  copyIcon?: string;
  /** e.g. "Copy {value}" */
  copyLabel?: string;
  copySuccessText?: string;
  copyFailedText?: string;
  arrowIcon?: string;
}

export interface SupportSectionConfig extends Activatable {
  badge?: HelpBadge;
  heading?: string;
  headingAccent?: string;
  subText?: string;
  statePanel?: Activatable & {
    icon?: string;
    title?: string;
    subtitle?: string;
    searchPlaceholder?: string;
    searchIcon?: string;
    noResult?: Activatable & { icon?: string; text?: string };
    utTag?: Activatable & { text?: string };
    showCount?: boolean;
    regionTabs?: HelpTab[];
  };
  stateContacts?: Record<string, StateContact>;
  utStates?: string[];
  stateModal?: {
    icon?: string;
    /** e.g. "{state} - Admin Contacts" */
    title?: string;
    /** e.g. "{count} admin contacts available" */
    subtitle?: string;
    stateIcon?: string;
    closeIcon?: string;
    closeLabel?: string;
    callIcon?: string;
    mailIcon?: string;
    hiddenValues?: string[];
    secondaryHelp?: Activatable & { icon?: string; text?: string; phone?: string; phoneIcon?: string };
  };
  divider?: Activatable & { icon?: string; text?: string; highlight?: string };
  nationalHelpDesk?: Activatable & {
    icon?: string;
    title?: string;
    description?: string;
    hours?: Activatable & { icon?: string; text?: string };
    contacts?: HelpDeskContact[];
  };
  ticket?: Activatable & {
    icon?: string;
    title?: string;
    description?: string;
    button?: { text?: string; icon?: string; arrowIcon?: string; url?: string; openInNewTab?: boolean };
  };
  features?: Activatable & { items?: Array<Activatable & { icon?: string; label?: string }> };
  toastDurationInMS?: number;
}

export interface HelpCenterConfig extends Activatable {
  styleData?: HelpCenterStyle;
  hero?: HelpCenterHero;
  roleTabs?: Activatable & { tabs?: HelpTab[] };
  contentTabs?: Activatable & { tabs?: HelpTab[] };
  noSearchResult?: HelpEmptyState;
  videoTutorials?: HelpContentSection;
  howToGuides?: HelpContentSection;
  faqs?: HelpContentSection;
  supportSection?: SupportSectionConfig;
}
