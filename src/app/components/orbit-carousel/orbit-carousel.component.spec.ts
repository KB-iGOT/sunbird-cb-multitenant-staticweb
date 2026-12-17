import { OrbitCarouselComponent } from './orbit-carousel.component';

describe('OrbitCarouselComponent', () => {
  let component: OrbitCarouselComponent;

  const section = (count: number, styleData: any = {}, extraData: any = {}): any => ({
    sectionId: 'capabilities',
    sectionType: 'orbitCarousel',
    styleData,
    data: {
      items: [
        ...Array.from({ length: count }, (_, index) => ({ title: `Item ${index + 1}` })),
        { title: 'Hidden', active: false },
      ],
      ...extraData,
    },
  });

  const create = (config: any): OrbitCarouselComponent => {
    component = new OrbitCarouselComponent();
    component.section = config;
    component.ngOnChanges();
    return component;
  };

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    component.ngOnDestroy();
    jest.useRealTimers();
  });

  it('places the active items on a ring, the first at the top and the rest clockwise', () => {
    create(section(4));

    expect(component.items.map(item => item.title)).toEqual(['Item 1', 'Item 2', 'Item 3', 'Item 4']);
    expect(component.items[0].left).toBeCloseTo(50);
    expect(component.items[0].top).toBeCloseTo(16);
    expect(component.items[1].left).toBeCloseTo(84);
    expect(component.items[1].top).toBeCloseTo(50);
    expect(component.activeIndex).toBe(0);
    expect(component.activeItem!.title).toBe('Item 1');
  });

  it('builds a CSS mask url for items with an icon', () => {
    create({
      data: { items: [{ title: 'With icon', icon: 'assets/a "b".svg' }, { title: 'No icon' }] },
    });

    expect(component.items[0].iconMask).toBe('url("assets/a \\"b\\".svg")');
    expect(component.items[1].iconMask).toBeNull();
  });

  it('renders nothing without a section', () => {
    create(null);

    expect(component.items).toEqual([]);
    expect(component.activeItem).toBeNull();
    expect(component.style).toEqual({});
    expect(component.data).toEqual({});
    expect(component.showNavs).toBe(false);
    expect(component.showDots).toBe(false);
  });

  it('exposes the section style and data', () => {
    create(section(1, { backgroundColor: '#fff' }));

    expect(component.style).toEqual({ backgroundColor: '#fff' });
    expect(component.data.items!.length).toBe(2);
  });

  it('shows the arrows and dots for more than one item unless switched off', () => {
    expect(create(section(2)).showNavs).toBe(true);
    expect(component.showDots).toBe(true);

    create(section(2, {}, { sliderConfig: { showNavs: false, showDots: false } }));
    expect(component.showNavs).toBe(false);
    expect(component.showDots).toBe(false);

    create(section(2, {}, { sliderConfig: {} }));
    expect(component.showNavs).toBe(true);
    expect(component.showDots).toBe(true);

    create(section(1));
    expect(component.showNavs).toBe(false);
    expect(component.showDots).toBe(false);
  });

  it('moves to the next and previous item, wrapping around', () => {
    create(section(3));

    component.next();
    expect(component.activeIndex).toBe(1);
    component.prev();
    component.prev();
    expect(component.activeIndex).toBe(2);
    component.next();
    expect(component.activeIndex).toBe(0);
    component.select(5);
    expect(component.activeIndex).toBe(2);
  });

  it('stays on the first index without items', () => {
    create(section(0));

    component.next();

    expect(component.activeIndex).toBe(0);
  });

  it('plays automatically at the configured interval', () => {
    create(section(3, { autoPlay: true, autoPlayInterval: '1000' }));

    jest.advanceTimersByTime(999);
    expect(component.activeIndex).toBe(0);
    jest.advanceTimersByTime(1);
    expect(component.activeIndex).toBe(1);
    jest.advanceTimersByTime(2000);
    expect(component.activeIndex).toBe(0);
  });

  it('plays automatically every four seconds by default', () => {
    create(section(2, { autoPlay: true, autoPlayInterval: 'abc' }));

    jest.advanceTimersByTime(4000);

    expect(component.activeIndex).toBe(1);
  });

  it('restarts the auto play after a manual selection', () => {
    create(section(3, { autoPlay: true, autoPlayInterval: 1000 }));

    jest.advanceTimersByTime(900);
    component.select(2);
    jest.advanceTimersByTime(900);
    expect(component.activeIndex).toBe(2);
    jest.advanceTimersByTime(100);
    expect(component.activeIndex).toBe(0);
  });

  it('does not play automatically when off or with a single item', () => {
    create(section(3));
    jest.advanceTimersByTime(10000);
    expect(component.activeIndex).toBe(0);

    create(section(1, { autoPlay: true }));
    jest.advanceTimersByTime(10000);
    expect(component.activeIndex).toBe(0);
  });

  it('stops the auto play', () => {
    create(section(3, { autoPlay: true, autoPlayInterval: 1000 }));

    component.stopAutoPlay();
    jest.advanceTimersByTime(5000);

    expect(component.activeIndex).toBe(0);
  });
});
