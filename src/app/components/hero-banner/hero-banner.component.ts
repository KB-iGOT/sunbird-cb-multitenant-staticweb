import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SlidersLibModule } from '@sunbird-cb/consumption';
import { HeroBannerData, HeroBannerStyle, HeroStatistic, PageSection } from '../../models/page-config.interface';
import { SectionBadgeComponent } from '../section-badge/section-badge.component';
import { isActive } from '../shared/page-link.directive';

const BANNER_SIZES = ['xs', 's', 'm', 'l', 'xl', 'xxl'];

/**
 * `heroBanner` section: badge, title, description, image slider, statistics and
 * the bottom wave. Slider, statistics and wave are taken from the default theme hero.
 */
@Component({
  selector: 'app-hero-banner',
  standalone: true,
  imports: [CommonModule, SlidersLibModule, SectionBadgeComponent],
  templateUrl: './hero-banner.component.html',
  styleUrls: ['./hero-banner.component.scss'],
})
export class HeroBannerComponent implements OnChanges {
  @Input() section: PageSection<HeroBannerData, HeroBannerStyle> | null = null;

  sliders: any[] = [];
  sliderStyle: any = null;
  statistics: HeroStatistic[] = [];

  ngOnChanges(): void {
    const data: HeroBannerData = this.section?.data ?? {};
    const sliderData = data.sliderData;
    this.sliders = isActive(sliderData)
      ? (sliderData?.sliders ?? []).filter(isActive).map(HeroBannerComponent.fillBannerSizes)
      : [];
    this.sliderStyle = sliderData?.styleData ?? {};
    this.statistics = (data.statistics ?? []).filter(isActive);
  }

  get style(): HeroBannerStyle {
    return this.section?.styleData ?? {};
  }

  /** Every banner size falls back to the largest one configured (same as the default theme). */
  private static fillBannerSizes(slide: any): any {
    const banners = { ...slide?.banners };
    // the first size with a url; empty strings count as missing
    const fallback = [banners.xl, banners.l, banners.m, banners.s, banners.xs, banners.xxl].find(Boolean);
    if (fallback) {
      BANNER_SIZES.forEach(size => {
        if (!banners[size]) {
          banners[size] = fallback;
        }
      });
    }
    return { ...slide, banners };
  }
}
