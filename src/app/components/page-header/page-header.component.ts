import { Component, HostBinding, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { PageButton, PageHeader, PageLink } from '../../models/page-config.interface';
import { PageLinkDirective, isActive, nonEmpty } from '../shared/page-link.directive';

/** Link types the header renders; the language pickers are not part of this header. */
const HEADER_LINK_TYPES = ['scroll', 'navigate', 'page', 'newTab', 'link', 'copy'];

/** Page header: logo, navigation and the sign in button, from `header` of the page configuration. */
@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule, MatIconModule, PageLinkDirective],
  templateUrl: './page-header.component.html',
  styleUrls: ['./page-header.component.scss'],
})
export class PageHeaderComponent implements OnChanges {
  @Input() header: PageHeader | null = null;
  /** Fallback logo when the header does not set one. */
  @Input() fallbackLogo = '';
  @Input() companyName = '';

  navItems: PageLink[] = [];
  loginButton: PageButton | null = null;
  loginButtonStyle: { [key: string]: string } = {};
  logoImage = '';
  logoLink: PageLink | null = null;
  menuOpen = false;

  /** `header.sticky`: the host is what sticks, since the inner <header> has no room to move inside it. */
  @HostBinding('class.is-sticky')
  get sticky(): boolean {
    return !!this.header?.sticky;
  }

  ngOnChanges(): void {
    const header = this.header ?? {};
    // empty strings from the config count as missing, hence nonEmpty() before `??` below
    this.navItems = (header.navigation ?? []).filter(nav =>
      isActive(nav) && HEADER_LINK_TYPES.includes(nav.type ? String(nav.type) : 'navigate'));

    const logo = header.logo;
    const logoImage = nonEmpty(logo?.image) ?? this.fallbackLogo;
    this.logoImage = isActive(logo) ? logoImage : '';
    // no `logo.link`: the logo takes the user to the tenant's landing page
    this.logoLink = nonEmpty(logo?.link) ? { url: logo?.link, type: 'navigate' } : { type: 'home' };

    const button = header.loginButton;
    this.loginButton = isActive(button) && button?.text
      ? { ...button, url: nonEmpty(button.link) ?? button.url, type: nonEmpty(button.type) ?? 'navigate' }
      : null;
    this.loginButtonStyle = {};
    if (button?.backgroundColor) {
      this.loginButtonStyle['background-color'] = button.backgroundColor;
    }
    if (button?.textColor) {
      this.loginButtonStyle.color = button.textColor;
    }
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu(): void {
    this.menuOpen = false;
  }
}
