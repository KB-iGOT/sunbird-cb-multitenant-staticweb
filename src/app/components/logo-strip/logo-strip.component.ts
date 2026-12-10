import { AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LogoStripData, LogoStripStyle, PageLink, PageSection, StripLogo } from '../../models/page-config.interface';
import { PageLinkDirective, isActive } from '../shared/page-link.directive';

/** Width of one logo slot while scrolling: 100px image + 40px padding (as in the default theme) */
const SLOT_WIDTH = 140;
const SCROLL_STEP_MS = 5000;
const TRANSITION_MS = 800;

/**
 * `logoStrip` section: title and a row of logos. With `styleData.scrolling` the
 * logos loop as a carousel, using the partners carousel of the default theme.
 */
@Component({
  selector: 'app-logo-strip',
  standalone: true,
  imports: [CommonModule, PageLinkDirective],
  templateUrl: './logo-strip.component.html',
  styleUrls: ['./logo-strip.component.scss'],
})
export class LogoStripComponent implements OnChanges, AfterViewInit, OnDestroy {
  @Input() section: PageSection<LogoStripData, LogoStripStyle> | null = null;

  @ViewChild('carouselTrack', { static: false }) carouselTrack?: ElementRef<HTMLElement>;

  logos: (StripLogo & { pageLink: PageLink | null })[] = [];
  private carouselInterval: any;
  private currentIndex = 0;

  ngOnChanges(): void {
    const logos = (this.section && this.section.data && this.section.data.logos) || [];
    this.logos = logos
      .filter(logo => isActive(logo) && !!logo.image)
      .map(logo => ({ ...logo, pageLink: logo.url ? { url: logo.url, type: logo.type || 'newTab' } : null }));
  }

  ngAfterViewInit(): void {
    this.startCarouselAnimation();
  }

  ngOnDestroy(): void {
    clearInterval(this.carouselInterval);
  }

  get style(): LogoStripStyle {
    return (this.section && this.section.styleData) || {};
  }

  get scrolling(): boolean {
    return !!this.style.scrolling && this.logos.length > 1;
  }

  get logoHeight(): number {
    return Number(this.style.logoHeight) > 0 ? Number(this.style.logoHeight) : 48;
  }

  /** Same loop as the default theme partners carousel: slide one logo, reset after a full set. */
  private startCarouselAnimation(): void {
    if (!this.scrolling) {
      return;
    }
    const originalImages = this.logos.length;

    this.carouselInterval = setInterval(() => {
      const track = this.carouselTrack && this.carouselTrack.nativeElement;
      if (!track) {
        return;
      }
      this.currentIndex++;
      track.style.transform = `translateX(${-(this.currentIndex * SLOT_WIDTH)}px)`;

      // Reset when we've moved through the original set (the cloned images are visible by then)
      if (this.currentIndex >= originalImages) {
        setTimeout(() => {
          track.style.transition = 'none';
          track.style.transform = 'translateX(0px)';
          this.currentIndex = 0;
          // Re-enable transition after reset
          setTimeout(() => {
            track.style.transition = `transform ${TRANSITION_MS / 1000}s ease-in-out`;
          }, 50);
        }, TRANSITION_MS);
      }
    }, SCROLL_STEP_MS);
  }
}
