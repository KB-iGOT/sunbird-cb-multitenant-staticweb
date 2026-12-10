import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatureCard, FeatureCardsData, FeatureCardsStyle, PageLink, PageSection } from '../../models/page-config.interface';
import { SectionBadgeComponent } from '../section-badge/section-badge.component';
import { PageLinkDirective, firstNonEmpty, isActive } from '../shared/page-link.directive';

type DisplayCard = FeatureCard & { pageLink: PageLink | null };

/** Copies of the cards rendered while looping: [before][shown][after]. */
const LOOP_COPIES = 3;
/** How long the track must stay still before a loop scroll counts as finished. */
const SCROLL_SETTLE_MS = 150;

/**
 * `featureCards` section: badge, title and a horizontal scroller of cards with an
 * icon or image. `styleData.columns` (and `responsiveColumns` on mobile) is the
 * number of cards visible at once; the rest are reached with the arrows.
 *
 * With `section.enableRotationalCards` the scroller loops: the cards are rendered
 * three times and the view is kept on the middle copy. Whenever a scroll settles
 * in the first or last copy it jumps, without animation, by one copy's width to
 * the identical spot in the middle copy, so the first card follows the last one
 * (and the other way round) and both arrows always work. Looping only kicks in
 * when the cards do not all fit; otherwise there is nothing to rotate.
 */
@Component({
  selector: 'app-feature-cards',
  standalone: true,
  imports: [CommonModule, SectionBadgeComponent, PageLinkDirective],
  templateUrl: './feature-cards.component.html',
  styleUrls: ['./feature-cards.component.scss'],
})
export class FeatureCardsComponent implements OnChanges, OnDestroy {
  @Input() section: PageSection<FeatureCardsData, FeatureCardsStyle> | null = null;

  /** The active cards, once each. */
  cards: DisplayCard[] = [];
  /** What the track renders: `cards`, or `LOOP_COPIES` copies of it while looping. */
  displayCards: { card: DisplayCard; clone: boolean }[] = [];
  /** True while the cards are rendered in copies and rotate. */
  looping = false;
  canScrollLeft = false;
  canScrollRight = false;

  private track: HTMLElement | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private trackWidth = 0;
  private recentrePending = false;
  private settleTimer: any = null;
  private destroyed = false;

  /** The track only exists while there are cards, so it is watched as it comes and goes. */
  @ViewChild('scrollTrack')
  set scrollTrack(ref: ElementRef<HTMLElement> | undefined) {
    const track = ref?.nativeElement ?? null;
    if (track === this.track) {
      return;
    }
    this.unwatchTrack();
    this.track = track;
    if (track && typeof ResizeObserver !== 'undefined') {
      // fires once on observe as well, which sets the initial state
      this.resizeObserver = new ResizeObserver(() => this.refresh());
      this.resizeObserver.observe(track);
    }
  }

  constructor(private readonly cdr: ChangeDetectorRef) {}

  ngOnChanges(): void {
    const cards = this.section?.data?.cards ?? [];
    this.cards = cards.filter(isActive).map(card => ({
      ...card,
      // an empty link type opens a new tab too
      pageLink: card.link ? { url: card.link, type: firstNonEmpty(card.linkType, 'newTab') } : null,
    }));
    // rendered once first; refresh() measures and switches to looping if needed
    this.setLooping(false);
    setTimeout(() => this.refresh());
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    clearTimeout(this.settleTimer);
    this.unwatchTrack();
  }

  get style(): FeatureCardsStyle {
    return this.section?.styleData ?? {};
  }

  get columns(): number {
    return Number(this.style.columns) > 0 ? Number(this.style.columns) : 3;
  }

  get responsiveColumns(): number {
    return Number(this.style.responsiveColumns) > 0 ? Number(this.style.responsiveColumns) : 1;
  }

  get rotational(): boolean {
    return this.section?.enableRotationalCards === true;
  }

  onTrackScroll(): void {
    this.updateScrollState();
    if (this.looping) {
      clearTimeout(this.settleTimer);
      this.settleTimer = setTimeout(() => this.wrapAround(), SCROLL_SETTLE_MS);
    }
  }

  /**
   * Which arrows are usable. While looping both always are; otherwise only when
   * there is more to scroll to on that side.
   */
  updateScrollState(): void {
    const track = this.track;
    if (!track) {
      this.canScrollLeft = false;
      this.canScrollRight = false;
      return;
    }
    if (this.looping) {
      this.canScrollLeft = true;
      this.canScrollRight = true;
      return;
    }
    // small tolerance for sub-pixel scroll positions
    this.canScrollLeft = track.scrollLeft > 4;
    this.canScrollRight = track.scrollLeft + track.clientWidth < track.scrollWidth - 4;
  }

  /** Scrolls by exactly one card (card width + gap); `direction` is -1 (left) or 1 (right). */
  scroll(direction: 1 | -1): void {
    const track = this.track;
    if (!track) {
      return;
    }
    if (this.looping) {
      // a quick run of clicks can reach an outer copy before it settles: wrap first
      this.wrapAround();
    }
    const card = track.querySelector<HTMLElement>('.feature-card');
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = card ? card.offsetWidth + gap : track.clientWidth;
    track.scrollBy({ left: direction * step, behavior: 'smooth' });
  }

  /** Measures the track for callbacks Angular does not see (resize observer, timers). */
  private refresh(): void {
    const track = this.track;
    if (this.destroyed || !track) {
      return;
    }
    const before = `${this.looping}${this.canScrollLeft}${this.canScrollRight}`;

    const shouldLoop = this.rotational && this.cards.length > 1 && this.overflows();
    if (shouldLoop !== this.looping) {
      this.setLooping(shouldLoop);
    } else if (this.looping && track.clientWidth !== this.trackWidth) {
      // the cards changed width with the track: realign on the middle copy
      this.recentrePending = true;
    }
    this.trackWidth = track.clientWidth;
    this.updateScrollState();

    if (this.recentrePending || `${this.looping}${this.canScrollLeft}${this.canScrollRight}` !== before) {
      // synchronous: the copies are in the DOM right after this
      this.cdr.detectChanges();
    }
    if (this.recentrePending && this.looping) {
      // start on the first card of the middle copy (same view as the first copy's start)
      this.recentrePending = false;
      this.jumpTo(this.loopWidth());
    }
  }

  private setLooping(looping: boolean): void {
    this.looping = looping;
    const copies = looping ? LOOP_COPIES : 1;
    const middle = Math.floor(copies / 2);
    this.displayCards = [];
    for (let copy = 0; copy < copies; copy++) {
      this.cards.forEach(card => this.displayCards.push({ card, clone: copy !== middle }));
    }
    this.recentrePending = looping;
  }

  /** Whether one copy of the cards is wider than the track can show. */
  private overflows(): boolean {
    const track = this.track!;
    const cardEls = track.querySelectorAll<HTMLElement>('.feature-card');
    if (!cardEls.length) {
      return false;
    }
    const trackStyle = getComputedStyle(track);
    const gap = Number.parseFloat(trackStyle.columnGap) || 0;
    const visibleWidth = track.clientWidth
      - (Number.parseFloat(trackStyle.paddingLeft) || 0) - (Number.parseFloat(trackStyle.paddingRight) || 0);
    const setWidth = this.cards.length * (cardEls[0].offsetWidth + gap) - gap;
    return setWidth > visibleWidth + 1;
  }

  /** Width of one copy of the cards (distance from a card to its copy), 0 when not looping. */
  private loopWidth(): number {
    const cardEls = this.track?.querySelectorAll<HTMLElement>('.feature-card');
    const count = this.cards.length;
    if (!this.looping || !cardEls || cardEls.length < count * 2) {
      return 0;
    }
    return cardEls[count].offsetLeft - cardEls[0].offsetLeft;
  }

  /** Moves the view back into the middle copy; looks identical, so it is invisible. */
  private wrapAround(): void {
    const width = this.loopWidth();
    const track = this.track;
    if (!width || !track || this.destroyed) {
      return;
    }
    const position = track.scrollLeft;
    if (position < width - 1) {
      this.jumpTo(position + width);
    } else if (position >= 2 * width - 1) {
      this.jumpTo(position - width);
    }
  }

  /** Sets the scroll position at once, bypassing the track's smooth scrolling. */
  private jumpTo(left: number): void {
    const track = this.track;
    if (!track) {
      return;
    }
    track.style.scrollBehavior = 'auto';
    track.scrollLeft = left;
    track.style.scrollBehavior = '';
  }

  private unwatchTrack(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.track = null;
  }
}
