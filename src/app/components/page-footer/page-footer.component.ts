import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PageFooter, PageLink } from '../../models/page-config.interface';
import { PageLinkDirective, isActive } from '../shared/page-link.directive';

const FOOTER_ALIGN: { [align: string]: string } = {
  left: 'left center',
  center: 'center center',
  right: 'right center',
};

/** Page footer: logo, links, contact, copyright and an optional image strip, from `footer`. */
@Component({
  selector: 'app-page-footer',
  standalone: true,
  imports: [CommonModule, PageLinkDirective],
  templateUrl: './page-footer.component.html',
  styleUrls: ['./page-footer.component.scss'],
})
export class PageFooterComponent implements OnChanges {
  @Input() footer: PageFooter | null = null;
  /** Fallback logo when the footer does not set one. */
  @Input() fallbackLogo = '';
  @Input() companyName = '';

  links: PageLink[] = [];
  socialLinks: PageLink[] = [];
  logoImage = '';
  imageStyle: { [key: string]: string } = {};

  ngOnChanges(): void {
    const footer = this.footer || {};
    this.links = (footer.links || []).filter(link => isActive(link) && !!link.label);
    this.socialLinks = (footer.socialLinks || []).filter(link => isActive(link) && !!link.url);
    this.logoImage = isActive(footer.logo) ? ((footer.logo && footer.logo.image) || this.fallbackLogo) : '';
    this.imageStyle = this.showImage ? PageFooterComponent.buildImageStyle(footer.image || {}) : {};
  }

  get showImage(): boolean {
    const image = this.footer && this.footer.image;
    return isActive(image) && !!(image && image.image);
  }

  get showContact(): boolean {
    const contact = this.footer && this.footer.contact;
    return isActive(contact) && !!contact && !!(contact.phone || contact.email || contact.address);
  }

  get copyright(): string {
    const copyright = this.footer && this.footer.copyright;
    return isActive(copyright) && copyright && copyright.text ? copyright.text : '';
  }

  /**
   * Same rules as the default theme footer image: `height` caps the strip and
   * `fit`/`align` decide how the image sits in that box.
   */
  private static buildImageStyle(image: NonNullable<PageFooter['image']>): { [key: string]: string } {
    const height = Number(image.height);
    if (!(height > 0)) {
      return {};
    }
    return {
      height: `${height}px`,
      'object-fit': image.fit || 'contain',
      'object-position': FOOTER_ALIGN[image.align || 'center'] || FOOTER_ALIGN.center,
    };
  }
}
