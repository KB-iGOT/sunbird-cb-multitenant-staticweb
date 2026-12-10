import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InitService } from '../../services/init.service';
import { FeatureCardsComponent } from './feature-cards.component';

describe('FeatureCardsComponent', () => {
  let fixture: ComponentFixture<FeatureCardsComponent>;

  const render = (cards: any[], styleData: any = { columns: 3 }, extra: any = {}): HTMLElement => {
    TestBed.configureTestingModule({
      imports: [FeatureCardsComponent],
      providers: [{ provide: InitService, useValue: { appConfig: { portalURL: '' } } }],
    });
    fixture = TestBed.createComponent(FeatureCardsComponent);
    fixture.componentRef.setInput('section', {
      sectionId: 'benefits',
      sectionType: 'featureCards',
      badge: { active: true, text: 'BENEFITS' },
      title: 'Your Next Step',
      styleData,
      data: { cards },
      ...extra,
    });
    fixture.detectChanges();
    return fixture.nativeElement;
  };

  it('renders the badge, title and active cards', () => {
    const element = render([
      { active: true, title: 'Environment', icon: 'eco.svg', description: 'Climate' },
      { active: false, title: 'Hidden' },
      { active: true, title: 'Leadership', image: 'lead.svg', description: 'Lead' },
    ]);

    expect(element.querySelector('.section-badge')!.textContent).toContain('BENEFITS');
    expect(element.querySelector('.section-title')!.textContent).toBe('Your Next Step');
    expect(element.querySelectorAll('.feature-card').length).toBe(2);
    const images = Array.from(element.querySelectorAll('.card-image')).map(img => img.getAttribute('src'));
    expect(images).toEqual(['eco.svg', 'lead.svg']);
    expect(element.querySelector('mat-icon')).toBeNull();
  });

  it('turns a card with a link into an anchor', () => {
    const element = render([{ active: true, title: 'Linked', icon: 'eco', link: 'https://a.org' }]);

    expect(element.querySelector('a.feature-card')!.getAttribute('href')).toBe('https://a.org');
  });

  it('uses the configured number of columns', () => {
    const element = render([], { columns: 4, responsiveColumns: 2 });
    const section = element.querySelector('.cards-section') as HTMLElement;

    expect(section.style.getPropertyValue('--card-columns')).toBe('4');
    expect(section.style.getPropertyValue('--card-columns-mobile')).toBe('2');
  });

  it('shows the left arrow only after scrolling and scrolls by one card', () => {
    const element = render([{ active: true, title: 'One' }, { active: true, title: 'Two' }]);
    const component = fixture.componentInstance;
    const track = element.querySelector('.cards-track') as HTMLElement;
    const firstCard = element.querySelector('.feature-card') as HTMLElement;
    jest.spyOn(track, 'scrollLeft', 'get').mockReturnValue(0);
    jest.spyOn(track, 'clientWidth', 'get').mockReturnValue(300);
    jest.spyOn(track, 'scrollWidth', 'get').mockReturnValue(900);
    jest.spyOn(firstCard, 'offsetWidth', 'get').mockReturnValue(250);
    // jsdom has no scrollBy
    const scrollBy = jest.fn();
    track.scrollBy = scrollBy;

    component.updateScrollState();
    expect(component.canScrollLeft).toBe(false);
    expect(component.canScrollRight).toBe(true);

    component.scroll(1);
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    expect(scrollBy).toHaveBeenCalledWith({ left: 250 + gap, behavior: 'smooth' });
  });

  describe('rotational cards', () => {
    const CARD_STEP = 276; // card width 250 + gap 26
    const fiveCards = ['A', 'B', 'C', 'D', 'E'].map(title => ({ active: true, title }));
    let scrollPosition: number;

    /** jsdom has no layout: give the track and cards a fixed geometry. */
    const fakeLayout = (track: HTMLElement): void => {
      jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(250);
      jest.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
        return Array.from(this.parentElement!.children).indexOf(this) * CARD_STEP;
      });
      jest.spyOn(track, 'clientWidth', 'get').mockReturnValue(600);
      scrollPosition = 0;
      Object.defineProperty(track, 'scrollLeft', {
        configurable: true,
        get: () => scrollPosition,
        set: (value: number) => (scrollPosition = value),
      });
    };

    const renderAndMeasure = (extra: any): { element: HTMLElement; component: FeatureCardsComponent } => {
      const element = render(fiveCards, { columns: 2 }, extra);
      fakeLayout(element.querySelector('.cards-track') as HTMLElement);
      const component = fixture.componentInstance;
      (component as any).refresh();
      return { element, component };
    };

    afterEach(() => {
      jest.restoreAllMocks();
      jest.useRealTimers();
    });

    it('loops when enabled and the cards overflow, starting on the middle copy', () => {
      const { element, component } = renderAndMeasure({ enableRotationalCards: true });

      expect(component.looping).toBe(true);
      expect(element.querySelectorAll('.feature-card').length).toBe(15);
      expect(element.querySelectorAll('.feature-card[aria-hidden="true"]').length).toBe(10);
      expect(component.canScrollLeft).toBe(true);
      expect(component.canScrollRight).toBe(true);
      expect(scrollPosition).toBe(5 * CARD_STEP);
    });

    it('wraps from past the last card back to the first once the scroll settles', () => {
      jest.useFakeTimers();
      const { component } = renderAndMeasure({ enableRotationalCards: true });

      scrollPosition = 10 * CARD_STEP; // first card of the last copy
      component.onTrackScroll();
      jest.advanceTimersByTime(200);
      expect(scrollPosition).toBe(5 * CARD_STEP);

      scrollPosition = 4 * CARD_STEP; // last card of the first copy
      component.onTrackScroll();
      jest.advanceTimersByTime(200);
      expect(scrollPosition).toBe(9 * CARD_STEP);
    });

    it('does not loop without the flag', () => {
      const { element, component } = renderAndMeasure({});

      expect(component.looping).toBe(false);
      expect(element.querySelectorAll('.feature-card').length).toBe(5);
      expect(component.canScrollLeft).toBe(false);
    });
  });
});
