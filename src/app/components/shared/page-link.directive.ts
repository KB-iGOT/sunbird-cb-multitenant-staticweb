import { Directive, HostBinding, HostListener, Input, OnChanges, OnDestroy, Optional } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { InitService } from '../../services/init.service';
import { PageLink } from '../../models/page-config.interface';
import { getTenantIdFromPath } from '../../constant/app-pages';

const DEFAULT_COPIED_LABEL = 'Copied!';
/** How long the 'Copied!' label replaces the link label */
const COPIED_FEEDBACK_MS = 2000;
const ABSOLUTE_URL = /^([a-z][a-z\d+.-]*:|\/\/)/i;

/** A block is shown unless the configuration sets `active: false`. */
export function isActive(item: { active?: boolean } | null | undefined): boolean {
  return !!item && item.active !== false;
}

/**
 * The value, or undefined when it is missing or an empty string. Config fields often come
 * as "" when unset, which `??` alone would keep: `nonEmpty(value) ?? fallback` falls back for both.
 */
export function nonEmpty<T extends string>(value: T | null | undefined): T | undefined {
  return value === '' ? undefined : value ?? undefined;
}

/** The url without trailing slashes (a loop, not a regex, so it cannot backtrack). */
export function trimTrailingSlashes(url: string): string {
  let end = url.length;
  while (end > 0 && url[end - 1] === '/') {
    end--;
  }
  return url.slice(0, end);
}

/** Smooth scrolls to the element with this id, with or without a leading '#'. */
export function scrollToSection(sectionId: string | null | undefined): void {
  const id = (sectionId ?? '').replace(/^#/, '');
  const section = id ? document.getElementById(id) : null;
  if (section) {
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/** The async clipboard api is missing on http origins and older browsers. */
export function writeToClipboard(text: string): Promise<void> {
  const clipboard = navigator.clipboard;
  if (clipboard?.writeText) {
    return clipboard.writeText(text);
  }
  return new Promise<void>((resolve, reject) => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-1000px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    // execCommand is deprecated but is the only copy api left where navigator.clipboard is missing
    const copied = document.execCommand('copy'); // NOSONAR
    document.body.removeChild(textarea);
    if (copied) {
      resolve();
    } else {
      reject(new Error('The browser refused to copy the text'));
    }
  });
}

/** Joins a relative url to the portal url; absolute urls are returned as is. */
export function resolvePortalUrl(url: string, portalUrl: string): string {
  if (!url || ABSOLUTE_URL.test(url) || !portalUrl) {
    return url;
  }
  return `${trimTrailingSlashes(portalUrl)}/${url.replace(/^\/+/, '')}`;
}

/**
 * Url of a page of this app under the current tenant id: 'partner-with-us' on '/iiidem'
 * gives '/iiidem/partner-with-us'. Absolute urls are returned as is.
 */
export function resolveAppPageUrl(url: string, pathname: string): string {
  if (!url || ABSOLUTE_URL.test(url)) {
    return url;
  }
  const tenantId = getTenantIdFromPath(pathname);
  const page = url.replace(/^\/+/, '');
  return tenantId ? `/${tenantId}/${page}` : `/${page}`;
}

/** Ctrl/Cmd/Shift/Alt or a non-primary button: the browser opens the href itself (new tab, window...). */
function opensElsewhere(event: Event): boolean {
  const mouse = event as MouseEvent;
  return !!(mouse.ctrlKey || mouse.metaKey || mouse.shiftKey || mouse.altKey) || (mouse.button ?? 0) !== 0;
}

/**
 * Makes an anchor behave as the configured link type:
 * `<a [appPageLink]="link" #pl="pageLink">{{ pl.copied ? link.copiedLabel : link.label }}</a>`
 */
@Directive({
  selector: 'a[appPageLink]',
  standalone: true,
  exportAs: 'pageLink',
})
export class PageLinkDirective implements OnChanges, OnDestroy {
  @Input('appPageLink') link: PageLink | null = null;

  @HostBinding('attr.href') href: string | null = null;
  @HostBinding('attr.target') target: string | null = null;
  @HostBinding('attr.rel') rel: string | null = null;
  @HostBinding('attr.role') role: string | null = null;

  /** True for a moment after a 'copy' link put its text on the clipboard. */
  copied = false;
  private copiedTimeout: any;

  constructor(
    private readonly initService: InitService,
    @Optional() private readonly router?: Router,
    @Optional() private readonly route?: ActivatedRoute,
  ) {}

  // empty strings from the config count as missing, hence nonEmpty() before `??` below
  get type(): string {
    return String(nonEmpty(this.link?.type) ?? 'navigate');
  }

  get copiedLabel(): string {
    return nonEmpty(this.link?.copiedLabel) ?? DEFAULT_COPIED_LABEL;
  }

  ngOnChanges(): void {
    const link = this.link ?? {};
    const url = link.url ?? '';
    this.target = null;
    this.rel = null;
    this.role = null;

    switch (this.type) {
      case 'scroll':
        // on a sub-page such as /helpcenter the section lives on the home page
        this.href = `${this.onSubPage ? this.homePath : ''}#${this.sectionId}`;
        break;
      case 'page':
        this.href = resolveAppPageUrl(url, window.location.pathname) || null;
        break;
      case 'home':
        // the tenant's landing page, e.g. the header logo
        this.href = this.homePath;
        break;
      case 'copy':
        this.href = '#';
        this.role = 'button';
        break;
      case 'newTab':
      case 'link':
        this.href = this.resolveUrl(url);
        if (this.href) {
          this.target = '_blank';
          this.rel = 'noopener noreferrer';
        }
        break;
      default:
        this.href = this.resolveUrl(url);
    }
  }

  @HostListener('click', ['$event'])
  onClick(event: Event): void {
    const link = this.link ?? {};
    if (this.type === 'scroll') {
      event.preventDefault();
      if (this.onSubPage && this.router) {
        const sectionId = this.sectionId;
        // the home page renders its sections after the navigation, so scroll once it has
        this.router.navigateByUrl(this.homePath).then(() => setTimeout(() => scrollToSection(sectionId)));
      } else {
        scrollToSection(this.sectionId);
      }
    } else if (this.type === 'home') {
      if (opensElsewhere(event)) {
        return;
      }
      event.preventDefault();
      if (this.onSubPage && this.router) {
        this.router.navigateByUrl(this.homePath);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (this.type === 'copy') {
      event.preventDefault();
      // the first non-empty of copy text, label and url
      this.copy([link.copyText, link.label, link.url].find(Boolean) ?? '');
    } else if (this.type === 'page' && this.href && this.router && !ABSOLUTE_URL.test(this.href) && !opensElsewhere(event)) {
      // in-app page: route to it, keeping the loaded tenant configuration
      event.preventDefault();
      this.router.navigateByUrl(this.href);
    } else if (!this.href) {
      // an anchor without a url would reload the page
      event.preventDefault();
    }
  }

  ngOnDestroy(): void {
    clearTimeout(this.copiedTimeout);
  }

  private get sectionId(): string {
    const link = this.link ?? {};
    return (nonEmpty(link.sectionId) ?? link.url ?? '').replace(/^#/, '');
  }

  /** True on a page route such as /helpcenter or /:id/helpcenter. */
  private get onSubPage(): boolean {
    return !!this.route?.snapshot?.data?.['page'];
  }

  /** The tenant's home: /:id when the url names the tenant, else /. */
  private get homePath(): string {
    const id = this.route?.snapshot?.paramMap?.get('id');
    return id ? `/${encodeURIComponent(id)}` : '/';
  }

  private resolveUrl(url: string): string | null {
    return resolvePortalUrl(url, this.initService.appConfig.portalURL) || null;
  }

  private copy(text: string): void {
    if (!text) {
      return;
    }
    writeToClipboard(text)
      .then(() => {
        this.copied = true;
        clearTimeout(this.copiedTimeout);
        this.copiedTimeout = setTimeout(() => {
          this.copied = false;
        }, COPIED_FEEDBACK_MS);
      })
      .catch(() => {
        // nothing to confirm when the browser refuses the clipboard
      });
  }
}
