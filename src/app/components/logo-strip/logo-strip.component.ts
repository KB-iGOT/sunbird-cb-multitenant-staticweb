import {
  AfterViewInit, ChangeDetectorRef, Component, ElementRef, HostListener, Input, OnChanges, OnDestroy, ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { LogoStripData, LogoStripStyle, PageLink, PageSection, StripLogo } from '../../models/page-config.interface';
import { PageLinkDirective, firstNonEmpty, isActive } from '../shared/page-link.directive';

type CarouselLogo = StripLogo & { pageLink: PageLink | null };

/** Pause between two slides, when the section has no `pauseTimeInMS`. */
const DEFAULT_PAUSE_MS = 2500;
/** How long one slide takes (linear), when the section has no `slideInMS`. */
const DEFAULT_SLIDE_MS = 2000;
/** Slot width used when the carousel cannot be measured. */
const FALLBACK_SLOT_WIDTH = 160;
/** Logos in view per screen width: 7 on desktop, fewer on small screens. */
const ITEMS_PER_VIEW: { minWidth: number; items: number }[] = [
  { minWidth: 991, items: 7 },
  { minWidth: 767, items: 6 },
  { minWidth: 600, items: 5 },
  { minWidth: 400, items: 3 },
  { minWidth: 0, items: 2 },
];
const MAX_ITEMS_PER_VIEW = 7;

/**
 * `logoStrip` section: title and a single row of logos. Every few seconds the row slides
 * slowly left by one logo: the first logo leaves on the left and the next one comes in on
 * the right, in an endless loop. Hovering pauses it. A single logo is shown on its own.
 *
 * The row is as wide as the page and split into equal slots, 7 on desktop, and each logo
 * fills its slot's width (up to a maximum height).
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

  @ViewChild('carouselViewport', { static: false }) carouselViewport?: ElementRef<HTMLElement>;
  @ViewChild('carouselTrack', { static: false }) carouselTrack?: ElementRef<HTMLElement>;

  logos: CarouselLogo[] = [];
  /** The logos repeated so the row stays full while it loops. */
  trackLogos: CarouselLogo[] = [];
  /** Width of one logo slot: the row width divided by the logos in view. */
  slotWidth = FALLBACK_SLOT_WIDTH;
  paused = false;

  private timer: any;
  private currentIndex = 0;

  constructor(private readonly cdr: ChangeDetectorRef) {}

  ngOnChanges(): void {
    const logos = this.section?.data?.logos ?? [];
    this.logos = logos
      .filter(logo => isActive(logo) && !!logo.image)
      // an empty link type opens a new tab too
      .map(logo => ({ ...logo, pageLink: logo.url ? { url: logo.url, type: firstNonEmpty(logo.type, 'newTab') } : null }));
    this.trackLogos = this.buildTrack();
    this.start();
  }

  ngAfterViewInit(): void {
    this.measure();
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
  }

  @HostListener('window:resize')
  onResize(): void {
    this.measure();
  }

  get style(): LogoStripStyle {
    return this.section?.styleData ?? {};
  }

  /** Always a scrolling carousel (whatever `styleData.scrolling` says), unless there is a single logo. */
  get scrolling(): boolean {
    return this.logos.length > 1;
  }

  /** Wait between two slides: the section's `pauseTimeInMS`, or the default. */
  get pauseMs(): number {
    return toPositiveNumber(this.section?.pauseTimeInMS, DEFAULT_PAUSE_MS);
  }

  /** How long one slide takes: the section's `slideInMS`, or the default. */
  get slideMs(): number {
    return toPositiveNumber(this.section?.slideInMS, DEFAULT_SLIDE_MS);
  }

  get logoHeight(): number {
    return Number(this.style.logoHeight) > 0 ? Number(this.style.logoHeight) : 48;
  }

  /** Enough whole sets that after sliding through one set the view still shows a full row. */
  private buildTrack(): CarouselLogo[] {
    if (!this.logos.length) {
      return [];
    }
    const copies = 1 + Math.ceil((MAX_ITEMS_PER_VIEW + 1) / this.logos.length);
    const track: CarouselLogo[] = [];
    for (let i = 0; i < copies; i++) {
      track.push(...this.logos);
    }
    return track;
  }

  /** Sizes the slots so the responsive number of logos fills the row width. */
  private measure(): void {
    const viewport = this.carouselViewport?.nativeElement;
    const width = viewport?.clientWidth ?? 0;
    const screenWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const items = (ITEMS_PER_VIEW.find(entry => screenWidth >= entry.minWidth) ?? ITEMS_PER_VIEW[0]).items;
    this.slotWidth = width > 0 ? width / items : FALLBACK_SLOT_WIDTH;
    this.cdr.detectChanges();

    // keep the current logo in place at the new size
    const track = this.carouselTrack?.nativeElement;
    if (track) {
      track.style.transition = 'none';
      track.style.transform = `translateX(${-this.currentIndex * this.slotWidth}px)`;
    }
  }

  private start(): void {
    clearTimeout(this.timer);
    this.currentIndex = 0;
    const track = this.carouselTrack?.nativeElement;
    if (track) {
      track.style.transition = 'none';
      track.style.transform = 'translateX(0px)';
    }
    if (this.scrolling) {
      this.scheduleNext();
    }
  }

  private scheduleNext(): void {
    this.timer = setTimeout(() => this.slide(), this.pauseMs);
  }

  /** Slides one logo to the left; after a whole set, jumps back to the identical start unseen. */
  private slide(): void {
    const track = this.carouselTrack?.nativeElement;
    if (!track || this.paused) {
      this.scheduleNext();
      return;
    }
    const slideMs = this.slideMs;
    this.currentIndex++;
    track.style.transition = `transform ${slideMs}ms linear`;
    track.style.transform = `translateX(${-this.currentIndex * this.slotWidth}px)`;

    this.timer = setTimeout(() => {
      if (this.currentIndex >= this.logos.length) {
        track.style.transition = 'none';
        track.style.transform = 'translateX(0px)';
        this.currentIndex = 0;
      }
      this.scheduleNext();
    }, slideMs);
  }
}

/** Reads a number that may come as a string ("2500"); falls back when missing, not a number or not above 0. */
function toPositiveNumber(value: number | string | undefined | null, fallback: number): number {
  const parsed = Number(value);
  return value !== null && value !== undefined && value !== '' && parsed > 0 ? parsed : fallback;
}
