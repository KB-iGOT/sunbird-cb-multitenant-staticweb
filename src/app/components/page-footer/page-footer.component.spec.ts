import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InitService } from '../../services/init.service';
import { PageFooterComponent } from './page-footer.component';

describe('PageFooterComponent', () => {
  let fixture: ComponentFixture<PageFooterComponent>;

  const footer = (): any => ({
    active: true,
    logo: { active: true, image: 'logo-white.svg', alt: 'Logo', height: 40 },
    image: { active: false, image: '', height: 12 },
    styleData: { backgroundColor: '#0C1F45', textColor: '#FFFFFF' },
    links: [
      { label: 'Privacy Policy', url: '/public/privacy-policy', active: true, type: 'navigate' },
      { label: 'Hidden', url: '/x', active: false },
      { label: 'Contact Us', url: 'https://example.org/contact', active: true, type: 'newTab' },
    ],
    socialLinks: [{ label: 'X', url: '', active: false }],
    contact: { active: false, address: 'New Delhi' },
    copyright: { active: true, text: '© 2026 Karmayogi Bharat. All rights reserved.' },
  });

  const render = (config: any): HTMLElement => {
    TestBed.configureTestingModule({
      imports: [PageFooterComponent],
      providers: [{ provide: InitService, useValue: { appConfig: { portalURL: 'https://portal.example.org' } } }],
    });
    fixture = TestBed.createComponent(PageFooterComponent);
    fixture.componentRef.setInput('footer', config);
    fixture.detectChanges();
    return fixture.nativeElement;
  };

  it('renders the logo, the active links and the copyright', () => {
    const element = render(footer());
    const links = Array.from(element.querySelectorAll('.footer-links a'));

    expect(element.querySelector('.footer-logo')!.getAttribute('src')).toBe('logo-white.svg');
    expect(links.map(a => a.textContent!.trim())).toEqual(['Privacy Policy', 'Contact Us']);
    expect(links[0].getAttribute('href')).toBe('https://portal.example.org/public/privacy-policy');
    expect(element.querySelector('.copyright')!.textContent).toContain('All rights reserved');
    expect(element.querySelector('.footer-contact')).toBeNull();
    expect(element.querySelector('.footer-image')).toBeNull();
  });

  it('renders the footer image with the default theme sizing rules', () => {
    const config = footer();
    config.image = { active: true, image: 'strip.png', height: 12, fit: 'fill', align: 'left' };
    const image = render(config).querySelector('.footer-image') as HTMLImageElement;

    expect(image.getAttribute('src')).toBe('strip.png');
    expect(image.style.height).toBe('12px');
    expect(image.style.objectFit).toBe('fill');
  });

  it('renders the contact block when active', () => {
    const config = footer();
    config.contact = { active: true, email: 'a@b.org', address: 'New Delhi' };
    const contact = render(config).querySelector('.footer-contact')!;

    expect(contact.textContent).toContain('New Delhi');
    expect(contact.querySelector('a')!.getAttribute('href')).toBe('mailto:a@b.org');
  });
});
