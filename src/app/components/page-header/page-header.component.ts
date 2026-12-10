import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { PageButton, PageHeader, PageLink } from '../../models/page-config.interface';
import { PageLinkDirective, firstNonEmpty, isActive } from '../shared/page-link.directive';

/** Link types the header renders; the language pickers are not part of this header. */
const HEADER_LINK_TYPES = ['scroll', 'navigate', 'newTab', 'link', 'copy'];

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

  ngOnChanges(): void {
    const header = this.header ?? {};
    // empty strings from the config count as missing, so ternaries are used instead of `??` below
    this.navItems = (header.navigation ?? []).filter(nav =>
      isActive(nav) && HEADER_LINK_TYPES.includes(nav.type ? String(nav.type) : 'navigate'));

    const logo = header.logo;
    const logoImage = logo?.image ? logo.image : this.fallbackLogo;
    this.logoImage = isActive(logo) ? logoImage : '';
    this.logoLink = logo?.link ? { url: logo.link, type: 'navigate' } : null;

    const button = header.loginButton;
    this.loginButton = isActive(button) && button?.text
      ? { ...button, url: firstNonEmpty(button.link, button.url), type: firstNonEmpty(button.type, 'navigate') }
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
