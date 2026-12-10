import { ComponentFixture, TestBed, discardPeriodicTasks, fakeAsync, tick } from '@angular/core/testing';
import { OrbitCarouselComponent } from './orbit-carousel.component';

describe('OrbitCarouselComponent', () => {
  let fixture: ComponentFixture<OrbitCarouselComponent>;

  const section = (styleData: any = {}): any => ({
    sectionId: 'capabilities',
    sectionType: 'orbitCarousel',
    title: 'Key Capabilities',
    styleData,
    data: {
      centerImage: { active: true, image: 'emblem.svg' },
      items: [
        { active: true, icon: 'school', label: 'One', title: 'One title', description: 'First' },
        { active: true, icon: 'event_note', label: 'Two', description: 'Second' },
        { active: false, icon: 'x', label: 'Hidden' },
        { active: true, icon: 'groups', label: 'Three', description: 'Third' },
        { active: true, icon: 'forum', label: 'Four', description: 'Fourth' },
      ],
    },
  });

  const render = (config: any): HTMLElement => {
    TestBed.configureTestingModule({ imports: [OrbitCarouselComponent] });
    fixture = TestBed.createComponent(OrbitCarouselComponent);
    fixture.componentRef.setInput('section', config);
    fixture.detectChanges();
    return fixture.nativeElement;
  };

  it('places the active items around the ring, the first at the top', () => {
    render(section());
    const items = fixture.componentInstance.items;

    expect(items.map(item => item.label)).toEqual(['One', 'Two', 'Three', 'Four']);
    expect(items[0].left).toBeCloseTo(50);
    expect(items[0].top).toBeCloseTo(16);
    expect(items[1].left).toBeCloseTo(84);
    expect(items[1].top).toBeCloseTo(50);
  });

  it('describes the selected item and moves with the arrows', () => {
    const element = render(section());
    expect(element.querySelector('.detail-title')!.textContent).toBe('One title');
    expect(element.querySelector('.detail-icon')!.getAttribute('src')).toBe('school');
    expect(element.querySelector('.orbit-icon img')!.getAttribute('src')).toBe('school');

    (element.querySelectorAll('.nav-button')[1] as HTMLElement).click();
    fixture.detectChanges();
    expect(element.querySelector('.detail-title')!.textContent).toBe('Two');

    (element.querySelectorAll('.nav-button')[0] as HTMLElement).click();
    (element.querySelectorAll('.nav-button')[0] as HTMLElement).click();
    fixture.detectChanges();
    expect(element.querySelector('.detail-title')!.textContent).toBe('Four');
  });

  it('selects an item when it is clicked', () => {
    const element = render(section());
    (element.querySelectorAll('.orbit-item')[2] as HTMLElement).click();
    fixture.detectChanges();

    expect(element.querySelector('.detail-title')!.textContent).toBe('Three');
    expect(element.querySelectorAll('.orbit-item')[2].classList).toContain('active');
  });

  it('steps through the items on its own when autoPlay is set', fakeAsync(() => {
    render(section({ autoPlay: true, autoPlayInterval: 1000 }));
    tick(1000);
    expect(fixture.componentInstance.activeIndex).toBe(1);

    fixture.componentInstance.stopAutoPlay();
    tick(3000);
    expect(fixture.componentInstance.activeIndex).toBe(1);
    discardPeriodicTasks();
  }));

  it('hides the arrows and dots when sliderConfig turns them off', () => {
    const config = section();
    config.data.sliderConfig = { showNavs: false, showDots: false };
    const element = render(config);

    expect(element.querySelector('.nav-button')).toBeNull();
    expect(element.querySelector('.dot')).toBeNull();
  });
});
