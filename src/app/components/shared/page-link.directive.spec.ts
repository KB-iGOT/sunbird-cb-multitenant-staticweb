import { Component } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flushMicrotasks, tick } from '@angular/core/testing';
import { InitService } from '../../services/init.service';
import { PageLink } from '../../models/page-config.interface';
import { PageLinkDirective, resolvePortalUrl } from './page-link.directive';

@Component({
  standalone: true,
  imports: [PageLinkDirective],
  template: `<a [appPageLink]="link" #pl="pageLink">{{ pl.copied ? pl.copiedLabel : link.label }}</a>`,
})
class HostComponent {
  link: PageLink = {};
}

describe('PageLinkDirective', () => {
  let fixture: ComponentFixture<HostComponent>;

  const render = (link: PageLink): HTMLAnchorElement => {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [{ provide: InitService, useValue: { appConfig: { portalURL: 'https://portal.example.org/' } } }],
    });
    fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.link = link;
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('a');
  };

  const click = (anchor: HTMLAnchorElement): Event => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    anchor.dispatchEvent(event);
    return event;
  };

  it('points a scroll link at its section and scrolls to it on click', () => {
    const section = document.createElement('section');
    section.id = 'about';
    section.scrollIntoView = jest.fn();
    document.body.appendChild(section);

    const anchor = render({ label: 'About', type: 'scroll', sectionId: 'about' });
    const event = click(anchor);

    expect(anchor.getAttribute('href')).toBe('#about');
    expect(event.defaultPrevented).toBe(true);
    expect(section.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    section.remove();
  });

  it('resolves a relative navigate url against the portal url, in the same tab', () => {
    const anchor = render({ label: 'Help', type: 'navigate', url: '/public/faq' });

    expect(anchor.getAttribute('href')).toBe('https://portal.example.org/public/faq');
    expect(anchor.getAttribute('target')).toBeNull();
  });

  it('opens newTab links in a new tab', () => {
    const anchor = render({ label: 'Contact', type: 'newTab', url: 'https://example.org/contact' });

    expect(anchor.getAttribute('href')).toBe('https://example.org/contact');
    expect(anchor.getAttribute('target')).toBe('_blank');
    expect(anchor.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('keeps a link without a url from reloading the page', () => {
    const anchor = render({ label: 'Nothing', type: 'navigate', url: '' });

    expect(anchor.hasAttribute('href')).toBe(false);
    expect(click(anchor).defaultPrevented).toBe(true);
  });

  it('copies the text of a copy link and confirms it for a moment', fakeAsync(() => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    const anchor = render({ label: '+91-11', type: 'copy', copyText: '+911100', copiedLabel: 'Done' });
    expect(click(anchor).defaultPrevented).toBe(true);
    flushMicrotasks();
    fixture.detectChanges();

    expect(writeText).toHaveBeenCalledWith('+911100');
    expect(anchor.textContent).toBe('Done');

    tick(2000);
    fixture.detectChanges();
    expect(anchor.textContent).toBe('+91-11');
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  }));

  it('leaves absolute urls alone', () => {
    expect(resolvePortalUrl('https://a.org/x', 'https://portal.org')).toBe('https://a.org/x');
    expect(resolvePortalUrl('mailto:a@b.org', 'https://portal.org')).toBe('mailto:a@b.org');
    expect(resolvePortalUrl('protected/v8/resource', 'https://portal.org/')).toBe('https://portal.org/protected/v8/resource');
  });
});
