import { ElementRef } from '@angular/core';
import { FeatureCardsComponent } from './feature-cards.component';

const CARD_WIDTH = 200;
const GAP = 20;
const STEP = CARD_WIDTH + GAP;

class ResizeObserverMock {
  static instances: ResizeObserverMock[] = [];
  observe = jest.fn();
  disconnect = jest.fn();

  constructor(public callback: () => void) {
    ResizeObserverMock.instances.push(this);
  }

  trigger(): void {
    this.callback();
  }
}

describe('FeatureCardsComponent', () => {
  let component: FeatureCardsComponent;
  let cdr: any;
  let track: any;
  let size: { clientWidth: number; scrollWidth: number };
  let computedStyle: any;
  let originalResizeObserver: any;

  const cards = (count: number): any[] =>
    Array.from({ length: count }, (_, index) => ({ title: `Card ${index + 1}`, icon: `icon-${index}.svg` }));

  const section = (count: number, extra: any = {}, styleData: any = {}): any => ({
    sectionId: 'benefits',
    sectionType: 'featureCards',
    styleData,
    data: { cards: cards(count) },
    ...extra,
  });

  /** Puts `count` card elements in the track, as the template would. */
  const renderCards = (count: number): void => {
    track.innerHTML = '';
    for (let index = 0; index < count; index++) {
      const card = document.createElement('div');
      card.className = 'feature-card';
      Object.defineProperty(card, 'offsetWidth', { value: CARD_WIDTH });
      Object.defineProperty(card, 'offsetLeft', { value: index * STEP });
      track.append(card);
    }
  };

  const createTrack = (): any => {
    const element: any = document.createElement('div');
    Object.defineProperty(element, 'clientWidth', { get: () => size.clientWidth });
    Object.defineProperty(element, 'scrollWidth', { get: () => size.scrollWidth });
    Object.defineProperty(element, 'scrollLeft', { value: 0, writable: true });
    element.scrollBy = jest.fn();
    return element;
  };

  const create = (config: any, withTrack = true): FeatureCardsComponent => {
    component = new FeatureCardsComponent(cdr);
    component.section = config;
    component.ngOnChanges();
    renderCards(component.displayCards.length);
    if (withTrack) {
      component.scrollTrack = new ElementRef(track);
    }
    return component;
  };

  const observer = (): ResizeObserverMock => ResizeObserverMock.instances.slice(-1)[0];

  /** Creates a looping scroller of 4 cards, recentred on the middle copy. */
  const createLooping = (): FeatureCardsComponent => {
    create(section(4, { enableRotationalCards: true }));
    observer().trigger();
    return component;
  };

  beforeEach(() => {
    jest.useFakeTimers();
    originalResizeObserver = (globalThis as any).ResizeObserver;
    (globalThis as any).ResizeObserver = ResizeObserverMock;
    ResizeObserverMock.instances = [];
    size = { clientWidth: 700, scrollWidth: 900 };
    computedStyle = { columnGap: `${GAP}px`, paddingLeft: '10px', paddingRight: '10px' };
    jest.spyOn(globalThis, 'getComputedStyle').mockImplementation(() => computedStyle);
    track = createTrack();
    cdr = { detectChanges: jest.fn(() => renderCards(component.displayCards.length)) };
  });

  afterEach(() => {
    component.ngOnDestroy();
    (globalThis as any).ResizeObserver = originalResizeObserver;
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  describe('configuration', () => {
    it('falls back to the defaults without a section', () => {
      create(null, false);

      expect(component.cards).toEqual([]);
      expect(component.displayCards).toEqual([]);
      expect(component.style).toEqual({});
      expect(component.columns).toBe(3);
      expect(component.responsiveColumns).toBe(1);
      expect(component.rotational).toBe(false);
    });

    it('uses the configured columns', () => {
      create(section(1, { enableRotationalCards: true }, { columns: '4', responsiveColumns: 2 }), false);

      expect(component.style).toEqual({ columns: '4', responsiveColumns: 2 });
      expect(component.columns).toBe(4);
      expect(component.responsiveColumns).toBe(2);
      expect(component.rotational).toBe(true);
    });

    it('falls back to the default columns for invalid values', () => {
      create(section(1, {}, { columns: 'abc', responsiveColumns: 0 }), false);

      expect(component.columns).toBe(3);
      expect(component.responsiveColumns).toBe(1);
    });

    it('keeps the active cards once and links the ones with a link', () => {
      const config = section(0);
      config.data.cards = [
        { title: 'A', link: '/a' },
        { title: 'Hidden', active: false },
        { title: 'B', link: '/b', linkType: 'navigate' },
        { title: 'C' },
        { title: 'D', link: '/d', linkType: '' },
      ];

      create(config, false);

      expect(component.cards.map(card => card.title)).toEqual(['A', 'B', 'C', 'D']);
      expect(component.cards.map(card => card.pageLink)).toEqual([
        { url: '/a', type: 'newTab' },
        { url: '/b', type: 'navigate' },
        null,
        // an empty link type opens a new tab too
        { url: '/d', type: 'newTab' },
      ]);
      expect(component.displayCards.map(item => item.clone)).toEqual([false, false, false, false]);
      expect(component.looping).toBe(false);
    });
  });

  describe('track', () => {
    it('watches the track for size changes', () => {
      create(section(2));

      expect(ResizeObserverMock.instances.length).toBe(1);
      expect(observer().observe).toHaveBeenCalledWith(track);
    });

    it('ignores the same track being set again', () => {
      create(section(2));

      component.scrollTrack = new ElementRef(track);

      expect(ResizeObserverMock.instances.length).toBe(1);
    });

    it('stops watching when the track goes away', () => {
      create(section(2));
      const watcher = observer();

      component.scrollTrack = undefined;

      expect(watcher.disconnect).toHaveBeenCalled();
      component.updateScrollState();
      expect(component.canScrollLeft).toBe(false);
      expect(component.canScrollRight).toBe(false);
    });

    it('works without ResizeObserver support', () => {
      (globalThis as any).ResizeObserver = undefined;

      create(section(2));
      jest.runOnlyPendingTimers();

      expect(ResizeObserverMock.instances.length).toBe(0);
      expect(component.canScrollRight).toBe(true);
    });
  });

  describe('scroll state', () => {
    it('allows scrolling right at the start and left at the end', () => {
      create(section(4));

      component.updateScrollState();
      expect(component.canScrollLeft).toBe(false);
      expect(component.canScrollRight).toBe(true);

      track.scrollLeft = 200;
      component.onTrackScroll();
      expect(component.canScrollLeft).toBe(true);
      expect(component.canScrollRight).toBe(false);
    });

    it('has nothing to scroll without a track', () => {
      create(section(4), false);

      component.updateScrollState();

      expect(component.canScrollLeft).toBe(false);
      expect(component.canScrollRight).toBe(false);
    });
  });

  describe('scroll', () => {
    it('scrolls by one card and its gap in either direction', () => {
      create(section(4));

      component.scroll(1);
      component.scroll(-1);

      expect(track.scrollBy).toHaveBeenNthCalledWith(1, { left: STEP, behavior: 'smooth' });
      expect(track.scrollBy).toHaveBeenNthCalledWith(2, { left: -STEP, behavior: 'smooth' });
    });

    it('scrolls by the track width when there are no cards and no gap', () => {
      computedStyle = {};
      create(section(0));

      component.scroll(1);

      expect(track.scrollBy).toHaveBeenCalledWith({ left: 700, behavior: 'smooth' });
    });

    it('does nothing without a track', () => {
      create(section(4), false);

      expect(() => component.scroll(1)).not.toThrow();
      expect(track.scrollBy).not.toHaveBeenCalled();
    });
  });

  describe('looping', () => {
    it('renders three copies and starts on the middle one when the cards overflow', () => {
      createLooping();

      expect(component.looping).toBe(true);
      expect(component.displayCards.length).toBe(12);
      expect(component.displayCards.map(item => item.clone)).toEqual([
        true, true, true, true, false, false, false, false, true, true, true, true,
      ]);
      expect(component.canScrollLeft).toBe(true);
      expect(component.canScrollRight).toBe(true);
      expect(cdr.detectChanges).toHaveBeenCalled();
      expect(track.scrollLeft).toBe(4 * STEP);
    });

    it('starts looping from the first measurement after the changes', () => {
      create(section(4, { enableRotationalCards: true }));

      jest.runOnlyPendingTimers();

      expect(component.looping).toBe(true);
    });

    it('does not loop when the cards fit', () => {
      size.clientWidth = 1200;
      create(section(4, { enableRotationalCards: true }));

      observer().trigger();

      expect(component.looping).toBe(false);
      expect(component.displayCards.length).toBe(4);
    });

    it('does not loop a single card or when rotation is off', () => {
      create(section(1, { enableRotationalCards: true }));
      observer().trigger();
      expect(component.looping).toBe(false);

      component.ngOnDestroy();
      create(section(4));
      observer().trigger();
      expect(component.looping).toBe(false);
    });

    it('does not loop before the cards are rendered', () => {
      create(section(4, { enableRotationalCards: true }));
      track.innerHTML = '';

      observer().trigger();

      expect(component.looping).toBe(false);
    });

    it('only re-renders when the scroll state changes', () => {
      size.scrollWidth = 700;
      create(section(2));

      observer().trigger();

      expect(cdr.detectChanges).not.toHaveBeenCalled();
    });

    it('realigns on the middle copy when the track width changes', () => {
      createLooping();
      track.scrollLeft = 1000;

      observer().trigger();
      expect(track.scrollLeft).toBe(1000);

      size.clientWidth = 750;
      observer().trigger();
      expect(track.scrollLeft).toBe(4 * STEP);
    });

    it('stops looping when the cards fit again', () => {
      createLooping();

      size.clientWidth = 1200;
      observer().trigger();

      expect(component.looping).toBe(false);
      expect(component.displayCards.length).toBe(4);
    });

    it('wraps from the first copy into the middle one once the scroll settles', () => {
      createLooping();
      track.scrollLeft = 100;

      component.onTrackScroll();
      jest.advanceTimersByTime(149);
      expect(track.scrollLeft).toBe(100);
      jest.advanceTimersByTime(1);
      expect(track.scrollLeft).toBe(100 + 4 * STEP);
    });

    it('wraps from the last copy into the middle one', () => {
      createLooping();
      track.scrollLeft = 1800;

      component.onTrackScroll();
      jest.advanceTimersByTime(150);

      expect(track.scrollLeft).toBe(1800 - 4 * STEP);
    });

    it('stays put inside the middle copy', () => {
      createLooping();
      track.scrollLeft = 1000;

      component.onTrackScroll();
      jest.advanceTimersByTime(150);

      expect(track.scrollLeft).toBe(1000);
    });

    it('wraps before scrolling on a quick run of clicks', () => {
      createLooping();
      track.scrollLeft = 1800;

      component.scroll(1);

      expect(track.scrollLeft).toBe(1800 - 4 * STEP);
      expect(track.scrollBy).toHaveBeenCalledWith({ left: STEP, behavior: 'smooth' });
    });

    it('does not wrap while the copies are not rendered yet', () => {
      createLooping();
      renderCards(4);
      track.scrollLeft = 100;

      component.onTrackScroll();
      jest.advanceTimersByTime(150);

      expect(track.scrollLeft).toBe(100);
    });

    it('does not schedule a wrap when not looping', () => {
      create(section(4));
      track.scrollLeft = 100;

      component.onTrackScroll();
      jest.advanceTimersByTime(150);

      expect(track.scrollLeft).toBe(100);
    });
  });

  describe('destroy', () => {
    it('stops measuring, wrapping and watching the track', () => {
      createLooping();
      const watcher = observer();
      track.scrollLeft = 100;
      component.onTrackScroll();
      cdr.detectChanges.mockClear();

      component.ngOnDestroy();
      jest.advanceTimersByTime(150);
      watcher.trigger();

      expect(watcher.disconnect).toHaveBeenCalled();
      expect(track.scrollLeft).toBe(100);
      expect(cdr.detectChanges).not.toHaveBeenCalled();
    });

    it('ignores late measurements and jumps without a track', () => {
      create(section(4), false);

      jest.runOnlyPendingTimers();

      expect(() => (component as any).jumpTo(100)).not.toThrow();
      expect(() => (component as any).wrapAround()).not.toThrow();
      expect(cdr.detectChanges).not.toHaveBeenCalled();
    });
  });
});
