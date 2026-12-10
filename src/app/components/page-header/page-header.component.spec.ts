import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InitService } from '../../services/init.service';
import { PageHeaderComponent } from './page-header.component';

describe('PageHeaderComponent', () => {
  let fixture: ComponentFixture<PageHeaderComponent>;

  const render = (header: any): HTMLElement => {
    TestBed.configureTestingModule({
      imports: [PageHeaderComponent],
      providers: [{ provide: InitService, useValue: { appConfig: { portalURL: 'https://portal.example.org' } } }],
    });
    fixture = TestBed.createComponent(PageHeaderComponent);
    fixture.componentRef.setInput('header', header);
    fixture.componentRef.setInput('fallbackLogo', 'fallback.svg');
    fixture.detectChanges();
    return fixture.nativeElement;
  };

  const header = () => ({
    sticky: true,
    logo: { active: true, image: 'logo.svg', alt: 'Logo', height: 40 },
    navigation: [
      { label: 'About', type: 'scroll', sectionId: 'about', active: true },
      { label: 'Help', type: 'navigate', url: '/public/faq', active: false },
      { label: 'Language', type: 'language', active: true },
      { label: 'Contact', type: 'newTab', url: 'https://example.org', active: true },
    ],
    loginButton: { active: true, text: 'Sign In', link: 'protected/v8/resource', backgroundColor: '#1E4BA0', textColor: '#FFF' },
  });

  it('renders the active navigation items it supports', () => {
    const element = render(header());
    const labels = Array.from(element.querySelectorAll('.nav-link')).map(a => a.textContent!.trim());

    expect(labels).toEqual(['About', 'Contact']);
    expect(element.querySelector('.nav-link')!.getAttribute('href')).toBe('#about');
  });

  it('links the sign in button to the portal with its colours', () => {
    const button = render(header()).querySelector('.login-button') as HTMLAnchorElement;

    expect(button.textContent!.trim()).toBe('Sign In');
    expect(button.getAttribute('href')).toBe('https://portal.example.org/protected/v8/resource');
    expect(button.style.backgroundColor).toBe('rgb(30, 75, 160)');
  });

  it('hides the sign in button when inactive', () => {
    const config = header();
    config.loginButton.active = false;

    expect(render(config).querySelector('.login-button')).toBeNull();
  });

  it('uses the header logo, or the branding logo when the header has none', () => {
    expect(render(header()).querySelector('.header-logo img')!.getAttribute('src')).toBe('logo.svg');

    TestBed.resetTestingModule();
    const config: any = header();
    config.logo = { active: true };
    expect(render(config).querySelector('.header-logo img')!.getAttribute('src')).toBe('fallback.svg');
  });

  it('is sticky when configured', () => {
    expect(render(header()).querySelector('header')!.classList).toContain('is-sticky');
  });
});
