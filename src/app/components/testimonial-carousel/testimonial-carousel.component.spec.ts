import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TestimonialCarouselComponent } from './testimonial-carousel.component';

describe('TestimonialCarouselComponent', () => {
  let component: TestimonialCarouselComponent;
  let zone: any;
  let mediaQuery: any;
  let originalMatchMedia: any;

  const items = (count: number): any[] =>
    Array.from({ length: count }, (_, index) => ({ name: `Person ${index + 1}`, text: `Quote ${index + 1}` }));

  const section = (count: number, styleData: any = {}, sliderConfig?: any): any => ({
    sectionId: 'testimonials',
    sectionType: 'testimonialCarousel',
    styleData,
    data: {
      items: [...items(count), { name: 'Hidden', text: 'x', active: false }, { name: 'Empty', text: '' }],
      sliderConfig,
    },
  });

  const create = (config: any, init = true): TestimonialCarouselComponent => {
    component = new TestimonialCarouselComponent(zone);
    component.section = config;
    if (init) {
      component.ngOnInit();
    }
    component.ngOnChanges();
    return component;
  };

  const mockMatchMedia = (matches: boolean, withListeners = true): void => {
    mediaQuery = { matches };
    if (withListeners) {
      mediaQuery.addEventListener = jest.fn();
      mediaQuery.removeEventListener = jest.fn();
    }
    (globalThis as any).matchMedia = jest.fn().mockReturnValue(mediaQuery);
  };

  beforeEach(() => {
    jest.useFakeTimers();
    originalMatchMedia = (globalThis as any).matchMedia;
    zone = { run: jest.fn((fn: () => void) => fn()) };
    mockMatchMedia(false);
  });

  afterEach(() => {
    component.ngOnDestroy();
    (globalThis as any).matchMedia = originalMatchMedia;
    jest.useRealTimers();
  });

  it('keeps the active items with text and pages them four at a time on desktop', () => {
    create(section(6));

    expect(component.items.length).toBe(6);
    expect(component.pages.map(page => page.length)).toEqual([4, 2]);
    expect(component.hasPages).toBe(true);
    expect(component.pageIndex).toBe(0);
    expect((globalThis as any).matchMedia).toHaveBeenCalledWith('(max-width: 767.98px)');
    expect(mediaQuery.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('uses the configured items per page', () => {
    create(section(6, { itemsPerPage: '3' }));

    expect(component.itemsPerPage).toBe(3);
    expect(component.pages.length).toBe(2);
  });

  it('pages one item at a time on mobile by default, or the responsive count', () => {
    mockMatchMedia(true);
    create(section(3));
    expect(component.itemsPerPage).toBe(1);
    expect(component.pages.length).toBe(3);

    component.ngOnDestroy();
    create(section(4, { responsiveItemsPerPage: 2 }));
    expect(component.itemsPerPage).toBe(2);
  });

  it('re-pages when the screen crosses the mobile breakpoint', () => {
    create(section(4));
    expect(component.pages.length).toBe(1);
    const onChange = mediaQuery.addEventListener.mock.calls[0][1];

    onChange({ matches: true });

    expect(zone.run).toHaveBeenCalled();
    expect(component.pages.length).toBe(4);
  });

  it('works without media query listeners', () => {
    mockMatchMedia(false, false);

    create(section(2));

    expect(component.pages.length).toBe(1);
    expect(() => component.ngOnDestroy()).not.toThrow();
  });

  it('works without matchMedia', () => {
    (globalThis as any).matchMedia = undefined;

    create(section(2));

    expect(component.itemsPerPage).toBe(4);
  });

  it('removes the media query listener on destroy', () => {
    create(section(2));

    component.ngOnDestroy();

    expect(mediaQuery.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('renders nothing without a section', () => {
    create(null, false);

    expect(component.items).toEqual([]);
    expect(component.pages).toEqual([]);
    expect(component.hasPages).toBe(false);
    expect(component.style).toEqual({});
    expect(component.config).toEqual({});
  });

  it('exposes the slider config', () => {
    create(section(1, {}, { autoPlay: false }));

    expect(component.config).toEqual({ autoPlay: false });
  });

  it('moves between pages, wrapping around', () => {
    create(section(9));

    component.next();
    expect(component.pageIndex).toBe(1);
    component.prev();
    component.prev();
    expect(component.pageIndex).toBe(2);
    component.select(4);
    expect(component.pageIndex).toBe(1);
  });

  it('stays on the first page without pages', () => {
    create(section(0));

    component.next();

    expect(component.pageIndex).toBe(0);
  });

  it('keeps the page index within the pages when the items shrink', () => {
    create(section(9));
    component.select(2);

    component.section = section(2);
    component.ngOnChanges();

    expect(component.pageIndex).toBe(0);
  });

  it('plays automatically at the configured interval', () => {
    create(section(8, {}, { autoPlay: true, autoPlayInterval: 1000 }));

    jest.advanceTimersByTime(1000);
    expect(component.pageIndex).toBe(1);
    jest.advanceTimersByTime(1000);
    expect(component.pageIndex).toBe(0);
  });

  it('plays automatically every six seconds by default', () => {
    create(section(8, {}, { autoPlay: true }));

    jest.advanceTimersByTime(5999);
    expect(component.pageIndex).toBe(0);
    jest.advanceTimersByTime(1);
    expect(component.pageIndex).toBe(1);
  });

  it('does not play automatically with a single page', () => {
    create(section(2, {}, { autoPlay: true, autoPlayInterval: 1000 }));

    jest.advanceTimersByTime(5000);

    expect(component.pageIndex).toBe(0);
  });

  describe('updateTooltip', () => {
    const bubble = (scrollHeight: number, clientHeight: number, withText = true): HTMLElement => {
      const element = document.createElement('div');
      if (withText) {
        const text = document.createElement('p');
        text.className = 'bubble-text';
        Object.defineProperty(text, 'scrollHeight', { value: scrollHeight });
        Object.defineProperty(text, 'clientHeight', { value: clientHeight });
        element.append(text);
      }
      return element;
    };

    beforeEach(() => {
      create(section(1));
    });

    it('sets the full text as the title while the text is cut off', () => {
      const element = bubble(100, 50);

      component.updateTooltip(element, 'Full quote');

      expect(element.getAttribute('title')).toBe('Full quote');
    });

    it('removes the title when the text fits, is missing or has no text element', () => {
      const fits = bubble(50, 50);
      fits.setAttribute('title', 'old');
      component.updateTooltip(fits, 'Full quote');
      expect(fits.hasAttribute('title')).toBe(false);

      const clamped = bubble(100, 50);
      component.updateTooltip(clamped, undefined);
      expect(clamped.hasAttribute('title')).toBe(false);

      const empty = bubble(0, 0, false);
      component.updateTooltip(empty, 'Full quote');
      expect(empty.hasAttribute('title')).toBe(false);
    });
  });

  describe('initialsOf', () => {
    beforeEach(() => {
      create(section(1));
    });

    it('uses the configured initials', () => {
      expect(component.initialsOf({ initials: 'XY', name: 'Asha Rao' } as any)).toBe('XY');
    });

    it('takes the first letters of the first two words of the name or designation', () => {
      expect(component.initialsOf({ name: 'asha  rao kumar' } as any)).toBe('AR');
      expect(component.initialsOf({ designation: 'officer' } as any)).toBe('O');
    });

    it('uses the designation when the name is empty', () => {
      expect(component.initialsOf({ name: '', designation: 'chief officer' } as any)).toBe('CO');
    });

    it('is empty without a name or designation', () => {
      expect(component.initialsOf({} as any)).toBe('');
    });
  });

  describe('progress bar', () => {
    let fixture: ComponentFixture<TestimonialCarouselComponent>;

    const render = (sliderConfig?: any): HTMLElement => {
      TestBed.configureTestingModule({ imports: [TestimonialCarouselComponent, NoopAnimationsModule] });
      fixture = TestBed.createComponent(TestimonialCarouselComponent);
      fixture.componentRef.setInput('section', section(9, {}, sliderConfig));
      fixture.detectChanges();
      component = fixture.componentInstance;
      return fixture.nativeElement;
    };

    afterEach(() => fixture.destroy());

    it('is a native progress element with the current page of all pages', () => {
      const element = render();
      const progress = element.querySelector('progress') as HTMLProgressElement;

      expect(element.querySelector('[role="progressbar"]')).toBeNull();
      expect(progress.max).toBe(3);
      expect(progress.value).toBe(1);
      expect(progress.getAttribute('aria-label')).toBe('Page 1 of 3');

      component.next();
      fixture.detectChanges();
      expect(progress.value).toBe(2);
      expect(progress.getAttribute('aria-label')).toBe('Page 2 of 3');
    });

    it('is hidden when the slider config turns it off', () => {
      expect(render({ showProgressBar: false }).querySelector('progress')).toBeNull();
    });
  });
});
