import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InitService } from '../../services/init.service';
import { TenantService } from '../../services/tenant.service';
import { AppTelemetryService } from '../../services/telemetry.service';
import { DpiThemeComponent } from './dpi-theme.component';

const stub = (selector: string, input: string) => {
  @Component({ selector, standalone: true, template: '', inputs: [input, 'fallbackLogo', 'companyName'] })
  class StubComponent {}
  return StubComponent;
};

@Component({ selector: 'app-chatbot', standalone: true, template: '' })
class ChatbotStubComponent {}

const STUBS = [
  stub('app-page-header', 'header'),
  stub('app-page-footer', 'footer'),
  stub('app-hero-banner', 'section'),
  stub('app-image-collage-text', 'section'),
  stub('app-orbit-carousel', 'section'),
  stub('app-step-timeline', 'section'),
  stub('app-feature-cards', 'section'),
  stub('app-testimonial-carousel', 'section'),
  stub('app-logo-strip', 'section'),
  ChatbotStubComponent,
];

const buildConfig = (): any => ({
  id: 'igot-global',
  name: 'iGOT Karmayogi',
  themeName: 'dpi',
  theme: { themeName: 'theme-navy', primaryColor: '#1E4BA0', headingColor: '#1F2A4D', fontFamily: 'sans-serif' },
  branding: { logo: 'logo.svg', favicon: 'favicon.ico', companyName: 'Karmayogi Bharat' },
  header: { active: true, navigation: [] },
  footer: { active: true },
  sections: [
    { sectionId: 'hero', sectionType: 'heroBanner', active: true },
    { sectionId: 'about', sectionType: 'imageCollageWithText', active: true },
    { sectionId: 'capabilities', sectionType: 'orbitCarousel', active: true },
    { sectionId: 'userJourney', sectionType: 'stepTimeline', active: true },
    { sectionId: 'benefits', sectionType: 'featureCards', active: true },
    { sectionId: 'testimonials', sectionType: 'testimonialCarousel', active: true },
    { sectionId: 'partners', sectionType: 'logoStrip', active: true },
  ],
});

describe('DpiThemeComponent', () => {
  let fixture: ComponentFixture<DpiThemeComponent>;
  let tenantService: { applyTheme: jest.Mock; updateTitle: jest.Mock; updateFavicon: jest.Mock };
  let telemetry: { raiseImpression: jest.Mock };

  const create = (config: any): HTMLElement => {
    tenantService = { applyTheme: jest.fn(), updateTitle: jest.fn(), updateFavicon: jest.fn() };
    telemetry = { raiseImpression: jest.fn() };
    TestBed.configureTestingModule({
      imports: [DpiThemeComponent],
      providers: [
        { provide: InitService, useValue: { configDetails: config } },
        { provide: TenantService, useValue: tenantService },
        { provide: AppTelemetryService, useValue: telemetry },
      ],
    });
    TestBed.overrideComponent(DpiThemeComponent, { set: { imports: [CommonModule, ...STUBS] } });
    fixture = TestBed.createComponent(DpiThemeComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('renders every section with the component of its sectionType, in order', () => {
    const element = create(buildConfig());
    const sections = Array.from(element.querySelectorAll('main > section'));

    expect(sections.map(section => section.firstElementChild!.tagName.toLowerCase())).toEqual([
      'app-hero-banner',
      'app-image-collage-text',
      'app-orbit-carousel',
      'app-step-timeline',
      'app-feature-cards',
      'app-testimonial-carousel',
      'app-logo-strip',
    ]);
  });

  it('uses the sectionId as the section element id so scroll links can reach it', () => {
    const element = create(buildConfig());
    const ids = Array.from(element.querySelectorAll('main > section')).map(section => section.id);

    expect(ids).toEqual(['hero', 'about', 'capabilities', 'userJourney', 'benefits', 'testimonials', 'partners']);
  });

  it('passes the section item to its component', () => {
    const config = buildConfig();
    const element = create(config);
    const hero = fixture.debugElement.query(debug => debug.name === 'app-hero-banner');

    expect(element.querySelector('#hero')).not.toBeNull();
    expect(hero.componentInstance.section).toBe(config.sections[0]);
  });

  it('skips inactive sections and section types it has no component for', () => {
    const config = buildConfig();
    config.sections[1].active = false;
    config.sections.push({ sectionId: 'other', sectionType: 'somethingNew', active: true });
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    const element = create(config);

    expect(element.querySelector('#about')).toBeNull();
    expect(element.querySelector('#other')).toBeNull();
    expect(element.querySelectorAll('main > section').length).toBe(6);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('renders the header and footer unless they are inactive', () => {
    let element = create(buildConfig());
    expect(element.querySelector('app-page-header')).not.toBeNull();
    expect(element.querySelector('app-page-footer')).not.toBeNull();

    TestBed.resetTestingModule();
    const config = buildConfig();
    config.header.active = false;
    config.footer.active = false;
    element = create(config);
    expect(element.querySelector('app-page-header')).toBeNull();
    expect(element.querySelector('app-page-footer')).toBeNull();
  });

  it('exposes the theme colours as css custom properties', () => {
    const element = create(buildConfig());
    const root = element.querySelector('.dpi-theme') as HTMLElement;

    expect(root.style.getPropertyValue('--page-primary-color')).toBe('#1E4BA0');
    expect(root.style.getPropertyValue('--page-heading-color')).toBe('#1F2A4D');
    expect(root.style.fontFamily).toBe('sans-serif');
  });

  it('applies the theme, title and favicon and raises an impression', () => {
    const config = buildConfig();
    create(config);

    expect(tenantService.applyTheme).toHaveBeenCalledWith(config.theme);
    expect(tenantService.updateTitle).toHaveBeenCalledWith('iGOT Karmayogi');
    expect(tenantService.updateFavicon).toHaveBeenCalledWith('favicon.ico');
    expect(telemetry.raiseImpression).toHaveBeenCalled();
  });

  it('shows the chatbot only when it is enabled', () => {
    const config = buildConfig();
    let element = create(config);
    expect(element.querySelector('app-chatbot')).toBeNull();

    TestBed.resetTestingModule();
    element = create({ ...buildConfig(), jagochatbot: { enabled: 'true' } });
    expect(element.querySelector('app-chatbot')).not.toBeNull();
  });

  it('shows the not found message without a configuration', () => {
    const element = create(null);

    expect(element.textContent).toContain('Tenant Configuration Not Found');
    expect(element.querySelector('main')).toBeNull();
  });
});
