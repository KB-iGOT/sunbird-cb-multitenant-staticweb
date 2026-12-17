import { Component, OnInit, Optional } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { InitService } from '../../services/init.service';
import { TenantService } from '../../services/tenant.service';
import { AppTelemetryService } from '../../services/telemetry.service';
import { PageConfig, PageSection, PageTheme } from '../../models/page-config.interface';
import { resolveJagoChatbot } from '../../chatbot/chatbot.config';
import { ChatbotComponent } from '../../chatbot/chatbot.component';
import { isActive } from '../../components/shared/page-link.directive';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { HeroBannerComponent } from '../../components/hero-banner/hero-banner.component';
import { ImageCollageTextComponent } from '../../components/image-collage-text/image-collage-text.component';
import { OrbitCarouselComponent } from '../../components/orbit-carousel/orbit-carousel.component';
import { StepTimelineComponent } from '../../components/step-timeline/step-timeline.component';
import { FeatureCardsComponent } from '../../components/feature-cards/feature-cards.component';
import { TestimonialCarouselComponent } from '../../components/testimonial-carousel/testimonial-carousel.component';
import { LogoStripComponent } from '../../components/logo-strip/logo-strip.component';
import { HelpCenterModule } from '../../components/help-center/help-center.module';
import { PartnerWithUsComponent } from '../../components/partner-with-us/partner-with-us.component';
import { HelpCenterConfig, isPageRoute, PageRoute } from '../../models/help-center.interface';

/** `sectionType` values this theme renders; a section of any other type is skipped. */
export const DPI_SECTION_TYPES = [
  'heroBanner',
  'imageCollageWithText',
  'orbitCarousel',
  'stepTimeline',
  'featureCards',
  'testimonialCarousel',
  'logoStrip',
];

/** Theme colours exposed to the section components as css custom properties */
const THEME_VARIABLES: { [key in keyof PageTheme]?: string } = {
  primaryColor: '--page-primary-color',
  secondaryColor: '--page-secondary-color',
  accentColor: '--page-accent-color',
  highlightColor: '--page-highlight-color',
  backgroundColor: '--page-background-color',
  altBackgroundColor: '--page-alt-background-color',
  textColor: '--page-text-color',
  headingColor: '--page-heading-color',
};

const GENERIC_FONT_FAMILIES = ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui'];

/**
 * DPI theme: header, then every active entry of `sections` in order, then footer.
 * Each section is rendered by the component of its `sectionType` and wrapped in
 * an element whose id is its `sectionId`, so 'scroll' links can reach it.
 * On a sub-page route (route data `page`) the sections are replaced by that
 * page's component; header, footer and chatbot stay the same.
 */
@Component({
  selector: 'app-dpi-theme',
  standalone: true,
  imports: [
    CommonModule,
    ChatbotComponent,
    PageHeaderComponent,
    PageFooterComponent,
    HeroBannerComponent,
    ImageCollageTextComponent,
    OrbitCarouselComponent,
    StepTimelineComponent,
    FeatureCardsComponent,
    TestimonialCarouselComponent,
    LogoStripComponent,
    HelpCenterModule,
    PartnerWithUsComponent,
  ],
  templateUrl: './dpi-theme.component.html',
  styleUrls: ['./dpi-theme.component.scss'],
})
export class DpiThemeComponent implements OnInit {
  config: PageConfig | null = null;
  sections: PageSection[] = [];
  themeStyle: { [key: string]: string } = {};
  showChatbot = false;
  /** Sub-page shown in place of the sections, or null on the landing page. */
  page: PageRoute | null = null;
  helpCenter: HelpCenterConfig | null = null;
  /** True when the configuration has a `partnerWithUs` block. */
  hasPartnerWithUs = false;

  constructor(
    private initService: InitService,
    private tenantService: TenantService,
    private telemetrySvc: AppTelemetryService,
    @Optional() private route?: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    this.config = this.initService.configDetails || null;
    const config = this.config || {};
    const page = this.route?.snapshot?.data?.['page'];
    this.page = isPageRoute(page) ? page : null;
    this.helpCenter = isActive(config.helpCenter) ? config.helpCenter || null : null;
    this.hasPartnerWithUs = !!this.initService.configDetails?.partnerWithUs;
    if (this.page) {
      window.scrollTo(0, 0);
    }
    this.sections = (config.sections || []).filter(section => {
      if (!isActive(section)) {
        return false;
      }
      if (!DPI_SECTION_TYPES.includes(section.sectionType)) {
        console.warn(`DPI theme: no component for sectionType "${section.sectionType}" (${section.sectionId})`);
        return false;
      }
      return true;
    });
    this.themeStyle = DpiThemeComponent.buildThemeStyle(config.theme || {});
    this.showChatbot = resolveJagoChatbot(config as any).enabled;

    if (this.config) {
      if (config.theme) {
        this.tenantService.applyTheme(config.theme);
      }
      this.tenantService.updateTitle(config.name || (config.branding && config.branding.companyName) || document.title);
      if (config.branding && config.branding.favicon) {
        this.tenantService.updateFavicon(config.branding.favicon);
      }
      DpiThemeComponent.loadFont(config.theme && config.theme.fontFamily);
    }
    this.telemetrySvc.raiseImpression();
  }

  get headerActive(): boolean {
    return !!this.config && isActive(this.config.header);
  }

  get footerActive(): boolean {
    return !!this.config && isActive(this.config.footer);
  }

  trackBySection(index: number, section: PageSection): string {
    return section.sectionId || String(index);
  }

  private static buildThemeStyle(theme: PageTheme): { [key: string]: string } {
    const style: { [key: string]: string } = {};
    (Object.keys(THEME_VARIABLES) as (keyof PageTheme)[]).forEach(key => {
      const value = theme[key];
      if (value) {
        style[THEME_VARIABLES[key] as string] = value;
      }
    });
    if (theme.fontFamily) {
      style['font-family'] = theme.fontFamily;
    }
    return style;
  }

  /** Loads the first family of `fontFamily` from Google Fonts, unless it is a generic family. */
  private static loadFont(fontFamily: string | undefined): void {
    const family = (fontFamily || '').split(',')[0].trim().replace(/^['"]|['"]$/g, '');
    if (!family || GENERIC_FONT_FAMILIES.includes(family.toLowerCase())) {
      return;
    }
    const id = `page-font-${family.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    if (document.getElementById(id)) {
      return;
    }
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}:wght@400;500;600;700&display=swap`;
    document.head.appendChild(link);
  }
}
