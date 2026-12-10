import { ElementRef } from '@angular/core';
import { LogoStripComponent } from './logo-strip.component';

describe('LogoStripComponent', () => {
  let component: LogoStripComponent;
  let cdr: any;
  let track: HTMLElement;
  let viewport: HTMLElement;
  let originalInnerWidth: number;

  const section = (styleData: any = {}, extra: any = {}): any => ({
    sectionId: 'partners',
    sectionType: 'logoStrip',
    title: 'Content Partners',
    styleData,
    data: {
      logos: [
        { active: true, name: 'A', image: 'a.png', url: 'https://a.org', type: 'link' },
        { active: true, name: 'B', image: 'b.png', url: '' },
        { active: false, name: 'C', image: 'c.png' },
        { active: true, name: 'D', image: '' },
        { name: 'E', image: 'e.png', url: 'https://e.org' },
      ],
    },
    ...extra,
  });

  const setInnerWidth = (value: number): void => {
    Object.defineProperty(globalThis, 'innerWidth', { value, configurable: true, writable: true });
  };

  const create = (config: any, withElements = true): LogoStripComponent => {
    component = new LogoStripComponent(cdr);
    if (withElements) {
      component.carouselViewport = new ElementRef(viewport);
      component.carouselTrack = new ElementRef(track);
    }
    component.section = config;
    component.ngOnChanges();
    return component;
  };

  beforeEach(() => {
    jest.useFakeTimers();
    originalInnerWidth = globalThis.innerWidth;
    cdr = { detectChanges: jest.fn() };
    track = document.createElement('div');
    viewport = document.createElement('div');
    Object.defineProperty(viewport, 'clientWidth', { value: 700, configurable: true });
    setInnerWidth(1200);
  });

  afterEach(() => {
    component.ngOnDestroy();
    setInnerWidth(originalInnerWidth);
    jest.useRealTimers();
  });

  it('keeps the active logos with an image and links the ones with a url', () => {
    create(section());

    expect(component.logos.map(logo => logo.name)).toEqual(['A', 'B', 'E']);
    expect(component.logos[0].pageLink).toEqual({ url: 'https://a.org', type: 'link' });
    expect(component.logos[1].pageLink).toBeNull();
    expect(component.logos[2].pageLink).toEqual({ url: 'https://e.org', type: 'newTab' });
  });

  it('repeats whole sets of logos so the row stays full while looping', () => {
    create(section());

    // 1 + ceil((7 + 1) / 3) = 4 copies of the 3 logos
    expect(component.trackLogos.length).toBe(12);
    expect(component.scrolling).toBe(true);
  });

  it('renders nothing without a section', () => {
    create(null);

    expect(component.logos).toEqual([]);
    expect(component.trackLogos).toEqual([]);
    expect(component.scrolling).toBe(false);
    expect(component.style).toEqual({});
    expect(component.pauseMs).toBe(2500);
    expect(component.slideMs).toBe(2000);
    expect(component.logoHeight).toBe(48);
  });

  it('exposes the section style and logo height', () => {
    create(section({ logoHeight: '64', grayscale: true }));

    expect(component.style).toEqual({ logoHeight: '64', grayscale: true });
    expect(component.logoHeight).toBe(64);
  });

  it('falls back to the default logo height for invalid values', () => {
    expect(create(section({ logoHeight: 'abc' })).logoHeight).toBe(48);
  });

  it('uses the pause and slide times of the section, given as strings', () => {
    create(section({}, { pauseTimeInMS: '1000', slideInMS: '500' }));

    expect(component.pauseMs).toBe(1000);
    expect(component.slideMs).toBe(500);
  });

  it.each([
    ['not a number', 'abc', 'abc'],
    ['zero', '0', 0],
    ['empty', '', ''],
    ['null', null, null],
  ])('falls back to the default times when the values are %s', (_case, pauseTimeInMS, slideInMS) => {
    create(section({}, { pauseTimeInMS, slideInMS }));

    expect(component.pauseMs).toBe(2500);
    expect(component.slideMs).toBe(2000);
  });

  it('resets the track to the start when the section changes', () => {
    track.style.transform = 'translateX(-300px)';

    create(section());

    expect(track.style.transition).toBe('none');
    expect(track.style.transform).toBe('translateX(0px)');
  });

  describe('measure', () => {
    it.each([
      [1200, 7],
      [800, 6],
      [650, 5],
      [500, 3],
      [300, 2],
      [-1, 7],
    ])('sizes the slots for a %ipx screen to show %i logos', (screenWidth, items) => {
      setInnerWidth(screenWidth);
      create(section());

      component.ngAfterViewInit();

      expect(component.slotWidth).toBe(700 / items);
      expect(cdr.detectChanges).toHaveBeenCalled();
    });

    it('uses the fallback slot width when the carousel cannot be measured', () => {
      create(section(), false);

      component.onResize();

      expect(component.slotWidth).toBe(160);
    });

    it('keeps the current logo in place when resized', () => {
      create(section());
      component.ngAfterViewInit();
      jest.advanceTimersByTime(2500);
      Object.defineProperty(viewport, 'clientWidth', { value: 1400, configurable: true });

      component.onResize();

      expect(track.style.transition).toBe('none');
      expect(track.style.transform).toBe('translateX(-200px)');
    });
  });

  describe('sliding', () => {
    it('slides one logo left at a time by default and jumps back after a whole set', () => {
      create(section());
      component.ngAfterViewInit();

      jest.advanceTimersByTime(2499);
      expect(track.style.transform).toBe('translateX(0px)');
      jest.advanceTimersByTime(1);
      expect(track.style.transform).toBe('translateX(-100px)');
      expect(track.style.transition).toBe('transform 2000ms linear');

      jest.advanceTimersByTime(2000 + 2500);
      expect(track.style.transform).toBe('translateX(-200px)');
      jest.advanceTimersByTime(2000 + 2500);
      expect(track.style.transform).toBe('translateX(-300px)');

      // after the third logo of three the identical start is shown without a transition
      jest.advanceTimersByTime(2000);
      expect(track.style.transition).toBe('none');
      expect(track.style.transform).toBe('translateX(0px)');

      jest.advanceTimersByTime(2500);
      expect(track.style.transform).toBe('translateX(-100px)');
    });

    it('uses the pause and slide times of the section', () => {
      create(section({}, { pauseTimeInMS: 1000, slideInMS: 500 }));
      component.ngAfterViewInit();

      jest.advanceTimersByTime(1000);
      expect(track.style.transition).toBe('transform 500ms linear');
      jest.advanceTimersByTime(500 + 1000);
      expect(track.style.transform).toBe('translateX(-200px)');
    });

    it('waits while paused', () => {
      create(section());
      component.ngAfterViewInit();
      component.paused = true;

      jest.advanceTimersByTime(10000);
      expect(track.style.transform).toBe('translateX(0px)');

      component.paused = false;
      jest.advanceTimersByTime(2500);
      expect(track.style.transform).toBe('translateX(-100px)');
    });

    it('keeps waiting until the track is rendered', () => {
      create(section(), false);

      jest.advanceTimersByTime(5000);
      component.carouselTrack = new ElementRef(track);
      jest.advanceTimersByTime(2500);

      expect(track.style.transform).toBe('translateX(-160px)');
    });

    it('does not slide a single logo', () => {
      const config = section();
      config.data.logos = [config.data.logos[0]];
      create(config);

      jest.advanceTimersByTime(10000);

      expect(component.scrolling).toBe(false);
      expect(track.style.transform).toBe('translateX(0px)');
    });

    it('stops sliding on destroy', () => {
      create(section());

      component.ngOnDestroy();
      jest.advanceTimersByTime(10000);

      expect(track.style.transform).toBe('translateX(0px)');
    });
  });
});
