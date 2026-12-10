import { Component, Input, NgZone, OnChanges, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import {
  PageSection,
  Testimonial,
  TestimonialCarouselData,
  TestimonialCarouselStyle,
} from '../../models/page-config.interface';
import { isActive } from '../shared/page-link.directive';

/** Below this width `responsiveItemsPerPage` is used */
const MOBILE_QUERY = '(max-width: 767.98px)';
const DEFAULT_INTERVAL_MS = 6000;

/**
 * `testimonialCarousel` section: title on the left, pages of testimonial cards on
 * the right, with arrows and a progress bar to move between pages.
 */
@Component({
  selector: 'app-testimonial-carousel',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './testimonial-carousel.component.html',
  styleUrls: ['./testimonial-carousel.component.scss'],
})
export class TestimonialCarouselComponent implements OnInit, OnChanges, OnDestroy {
  @Input() section: PageSection<TestimonialCarouselData, TestimonialCarouselStyle> | null = null;

  items: Testimonial[] = [];
  pages: Testimonial[][] = [];
  pageIndex = 0;
  private isMobile = false;
  private mediaQuery: MediaQueryList | null = null;
  private timer: any;
  private readonly onMediaChange = (event: MediaQueryListEvent) => {
    this.zone.run(() => {
      this.isMobile = event.matches;
      this.paginate();
    });
  };

  constructor(private zone: NgZone) {}

  ngOnInit(): void {
    if (typeof window !== 'undefined' && window.matchMedia) {
      this.mediaQuery = window.matchMedia(MOBILE_QUERY);
      this.isMobile = this.mediaQuery.matches;
      if (this.mediaQuery.addEventListener) {
        this.mediaQuery.addEventListener('change', this.onMediaChange);
      }
    }
    this.paginate();
  }

  ngOnChanges(): void {
    const items = (this.section && this.section.data && this.section.data.items) || [];
    this.items = items.filter(item => isActive(item) && !!item.text);
    this.paginate();
  }

  ngOnDestroy(): void {
    this.stopAutoPlay();
    if (this.mediaQuery && this.mediaQuery.removeEventListener) {
      this.mediaQuery.removeEventListener('change', this.onMediaChange);
    }
  }

  get style(): TestimonialCarouselStyle {
    return (this.section && this.section.styleData) || {};
  }

  get config(): NonNullable<TestimonialCarouselData['sliderConfig']> {
    return (this.section && this.section.data && this.section.data.sliderConfig) || {};
  }

  get itemsPerPage(): number {
    const perPage = Number(this.isMobile ? this.style.responsiveItemsPerPage : this.style.itemsPerPage);
    return perPage > 0 ? perPage : (this.isMobile ? 1 : 4);
  }

  /** Share of the progress bar that is filled, in % */
  get progress(): number {
    return this.pages.length ? ((this.pageIndex + 1) / this.pages.length) * 100 : 0;
  }

  get hasPages(): boolean {
    return this.pages.length > 1;
  }

  next(): void {
    this.goTo(this.pageIndex + 1);
    this.startAutoPlay();
  }

  prev(): void {
    this.goTo(this.pageIndex - 1);
    this.startAutoPlay();
  }

  select(index: number): void {
    this.goTo(index);
    this.startAutoPlay();
  }

  /** Gives a bubble its full text as a tooltip, but only while the text is cut off. */
  updateTooltip(bubble: HTMLElement, text: string | undefined): void {
    const textEl = bubble.querySelector<HTMLElement>('.bubble-text');
    const clamped = !!textEl && textEl.scrollHeight > textEl.clientHeight + 1;
    if (clamped && text) {
      bubble.setAttribute('title', text);
    } else {
      bubble.removeAttribute('title');
    }
  }

  initialsOf(item: Testimonial): string {
    if (item.initials) {
      return item.initials;
    }
    const source = item.name || item.designation || '';
    return source.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0].toUpperCase()).join('');
  }

  private paginate(): void {
    const perPage = this.itemsPerPage;
    this.pages = [];
    for (let i = 0; i < this.items.length; i += perPage) {
      this.pages.push(this.items.slice(i, i + perPage));
    }
    this.pageIndex = Math.min(this.pageIndex, Math.max(this.pages.length - 1, 0));
    this.startAutoPlay();
  }

  private goTo(index: number): void {
    const count = this.pages.length;
    this.pageIndex = count ? (index + count) % count : 0;
  }

  private startAutoPlay(): void {
    this.stopAutoPlay();
    if (!this.config.autoPlay || !this.hasPages) {
      return;
    }
    const interval = Number(this.config.autoPlayInterval) > 0 ? Number(this.config.autoPlayInterval) : DEFAULT_INTERVAL_MS;
    this.timer = setInterval(() => this.goTo(this.pageIndex + 1), interval);
  }

  private stopAutoPlay(): void {
    clearInterval(this.timer);
    this.timer = null;
  }
}
