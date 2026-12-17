import { Component, Input, OnChanges, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { OrbitCarouselData, OrbitCarouselStyle, OrbitItem, PageSection } from '../../models/page-config.interface';
import { isActive } from '../shared/page-link.directive';

/** Radius of the ring the items sit on, in % of the orbit size */
const ITEM_RING_RADIUS = 34;
const DEFAULT_INTERVAL_MS = 4000;

interface PlacedOrbitItem extends OrbitItem {
  left: number;
  top: number;
  /** CSS `url()` of the icon, used as a mask so the icon takes the theme colour */
  iconMask: string | null;
}

/**
 * `orbitCarousel` section: items placed on a ring around a centre image, with the
 * selected item described next to it. Steps through the items on its own when
 * `styleData.autoPlay` is set, pausing while hovered.
 */
@Component({
  selector: 'app-orbit-carousel',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './orbit-carousel.component.html',
  styleUrls: ['./orbit-carousel.component.scss'],
})
export class OrbitCarouselComponent implements OnChanges, OnDestroy {
  @Input() section: PageSection<OrbitCarouselData, OrbitCarouselStyle> | null = null;

  items: PlacedOrbitItem[] = [];
  activeIndex = 0;
  private timer: any;

  ngOnChanges(): void {
    const items = (this.section?.data?.items ?? []).filter(isActive);
    this.items = items.map((item, index) => {
      // first item at the top, the rest clockwise
      const angle = (-90 + (360 / items.length) * index) * (Math.PI / 180);
      return {
        ...item,
        left: 50 + ITEM_RING_RADIUS * Math.cos(angle),
        top: 50 + ITEM_RING_RADIUS * Math.sin(angle),
        iconMask: item.icon ? `url("${item.icon.replace(/"/g, '\\"')}")` : null,
      };
    });
    this.activeIndex = 0;
    this.startAutoPlay();
  }

  ngOnDestroy(): void {
    this.stopAutoPlay();
  }

  get style(): OrbitCarouselStyle {
    return this.section?.styleData ?? {};
  }

  get data(): OrbitCarouselData {
    return this.section?.data ?? {};
  }

  /** Alt text of the centre picture ('' when not configured). */
  get centerAlt(): string {
    return this.data.centerImage?.alt ?? '';
  }

  get activeItem(): PlacedOrbitItem | null {
    return this.items[this.activeIndex] ?? null;
  }

  get showNavs(): boolean {
    return this.items.length > 1 && this.data.sliderConfig?.showNavs !== false;
  }

  get showDots(): boolean {
    return this.items.length > 1 && this.data.sliderConfig?.showDots !== false;
  }

  select(index: number): void {
    this.goTo(index);
    this.startAutoPlay();
  }

  next(): void {
    this.select(this.activeIndex + 1);
  }

  prev(): void {
    this.select(this.activeIndex - 1);
  }

  startAutoPlay(): void {
    this.stopAutoPlay();
    if (!this.style.autoPlay || this.items.length < 2) {
      return;
    }
    const interval = Number(this.style.autoPlayInterval) > 0 ? Number(this.style.autoPlayInterval) : DEFAULT_INTERVAL_MS;
    this.timer = setInterval(() => this.goTo(this.activeIndex + 1), interval);
  }

  stopAutoPlay(): void {
    clearInterval(this.timer);
    this.timer = null;
  }

  private goTo(index: number): void {
    const count = this.items.length;
    this.activeIndex = count ? (index + count) % count : 0;
  }
}
