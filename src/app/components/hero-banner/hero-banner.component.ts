import { Component, Input, OnChanges, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { SlidersLibModule } from '@sunbird-cb/consumption';
import { HeroBannerData, HeroBannerStyle, HeroStatistic, PageSection } from '../../models/page-config.interface';
import { SectionBadgeComponent } from '../section-badge/section-badge.component';
import { isActive, nonEmpty } from '../shared/page-link.directive';
import { formatStatistic, HeroStatisticsService } from './hero-statistics.service';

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
export class HeroBannerComponent implements OnChanges, OnDestroy {
  @Input() section: PageSection<HeroBannerData, HeroBannerStyle> | null = null;

  sliders: any[] = [];
  sliderStyle: any = null;
  statistics: HeroStatistic[] = [];

  private statisticsSubscription?: Subscription;

  constructor(private statisticsService: HeroStatisticsService) {}

  ngOnChanges(): void {
    const data: HeroBannerData = this.section?.data ?? {};
    const sliderData = data.sliderData;
    this.sliders = isActive(sliderData)
      ? (sliderData?.sliders ?? []).filter(isActive).map(HeroBannerComponent.fillBannerSizes)
      : [];
    this.sliderStyle = sliderData?.styleData ?? {};
    this.statistics = (data.statistics ?? []).filter(isActive);
    this.loadLiveStatistics(data);
  }

  ngOnDestroy(): void {
    this.statisticsSubscription?.unsubscribe();
  }

  get style(): HeroBannerStyle {
    return this.section?.styleData ?? {};
  }

  /**
   * With `statisticsApiCall: true` and a `statisticsApiUrl`, each statistic that names an `apiKey`
   * takes its count from that field of the response of that url, called as is.
   * A statistic with `applyUnits: true` shows the count in the units of its own `format`, or else
   * of `statisticsFormat` ("20 Million+"); any other statistic shows the plain count (20163142).
   * Without the url no call is made. The configured `value` stays shown until the response
   * arrives, and when the call fails or the field is missing or not a number.
   */
  private loadLiveStatistics(data: HeroBannerData): void {
    this.statisticsSubscription?.unsubscribe();
    this.statisticsSubscription = undefined;
    const url = nonEmpty(data.statisticsApiUrl);
    if (data.statisticsApiCall !== true || !url || !this.statistics.some(stat => nonEmpty(stat.apiKey))) {
      return;
    }
    this.statisticsSubscription = this.statisticsService.fetch(url).subscribe(response => {
      if (!response) {
        return;
      }
      this.statistics = this.statistics.map(stat => {
        // units only for a statistic that asks for them; otherwise the plain count
        const format = stat.applyUnits === true ? stat.format ?? data.statisticsFormat : null;
        const value = stat.apiKey ? formatStatistic(response[stat.apiKey], format) : undefined;
        return value === undefined ? stat : { ...stat, value };
      });
    });
  }

  /** Every banner size falls back to the largest one configured (same as the default theme). */
  private static fillBannerSizes(slide: any): any {
    const banners = { ...slide?.banners };
    // the first size with a url; empty strings count as missing
    const fallback = [banners.xl, banners.l, banners.m, banners.s, banners.xs, banners.xxl].find(Boolean);
    if (fallback) {
      BANNER_SIZES.forEach(size => {
        banners[size] = nonEmpty(banners[size]) ?? fallback;
      });
    }
    return { ...slide, banners };
  }
}
