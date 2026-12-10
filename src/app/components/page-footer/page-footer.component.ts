import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PageFooter, PageLink } from '../../models/page-config.interface';
import { PageLinkDirective, isActive, nonEmpty } from '../shared/page-link.directive';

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
    // an empty logo image falls back too
    const logo = nonEmpty(footer.logo?.image) ?? this.fallbackLogo;
    this.logoImage = isActive(footer.logo) ? logo : '';
    this.imageStyle = this.showImage ? PageFooterComponent.buildImageStyle(footer.image ?? {}) : {};
  }

  get showImage(): boolean {
    const image = this.footer?.image;
    return isActive(image) && !!image?.image;
  }

  get getAlt(): string {
    const image = this.footer?.image;
    return isActive(image) && image?.alt ? image.alt : '';
  }

  get showContact(): boolean {
    const contact = this.footer?.contact;
    // any non-empty detail; empty strings count as missing
    return isActive(contact) && !!contact && [contact.phone, contact.email, contact.address].some(Boolean);
  }

  get copyright(): string {
    const copyright = this.footer?.copyright;
    return isActive(copyright) && copyright?.text ? copyright.text : '';
  }

  /**
   * Same rules as the default theme footer image: `height` caps the strip and
   * `fit`/`align` decide how the image sits in that box.
   */
  private static buildImageStyle(image: NonNullable<PageFooter['image']>): { [key: string]: string } {
    const height = Number(image.height);
    // also covers a height that is not a number (NaN)
    if (Number.isNaN(height) || height <= 0) {
      return {};
    }
    return {
      height: `${height}px`,
      // an empty fit falls back to contain too
      'object-fit': nonEmpty(image.fit) ?? 'contain',
      'object-position': FOOTER_ALIGN[image.align ?? 'center'] ?? FOOTER_ALIGN.center,
    };
  }
}
