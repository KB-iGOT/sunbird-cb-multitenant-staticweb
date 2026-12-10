import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { PageButton, PageHeader, PageLink } from '../../models/page-config.interface';
import { PageLinkDirective, isActive } from '../shared/page-link.directive';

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
    const header = this.header || {};
    this.navItems = (header.navigation || []).filter(nav =>
      isActive(nav) && HEADER_LINK_TYPES.includes(String(nav.type || 'navigate')));

    const logo = header.logo;
    this.logoImage = isActive(logo) ? ((logo && logo.image) || this.fallbackLogo) : '';
    this.logoLink = logo && logo.link ? { url: logo.link, type: 'navigate' } : null;

    const button = header.loginButton;
    this.loginButton = isActive(button) && button && button.text
      ? { ...button, url: button.link || button.url, type: button.type || 'navigate' }
      : null;
    this.loginButtonStyle = {};
    if (button && button.backgroundColor) {
      this.loginButtonStyle['background-color'] = button.backgroundColor;
    }
    if (button && button.textColor) {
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
