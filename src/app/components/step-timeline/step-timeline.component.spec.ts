import { TestBed } from '@angular/core/testing';
import { StepTimelineComponent } from './step-timeline.component';

describe('StepTimelineComponent', () => {
  it('renders the active steps with their active points', () => {
    TestBed.configureTestingModule({ imports: [StepTimelineComponent] });
    const fixture = TestBed.createComponent(StepTimelineComponent);
    fixture.componentRef.setInput('section', {
      sectionId: 'userJourney',
      sectionType: 'stepTimeline',
      title: 'Enhanced User-journey',
      data: {
        steps: [
          {
            active: true, stepLabel: 'STEP 01', icon: 'how_to_reg', title: 'Onboard & Align', subtitle: 'Right skills',
            points: [{ active: true, text: 'Digital onboarding' }, { active: false, text: 'Hidden' }],
          },
          { active: false, title: 'Hidden step' },
          { active: true, stepLabel: 'STEP 02', icon: 'school', title: 'Personalise & Learn', points: [] },
        ],
      },
    });
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('.section-title')!.textContent).toBe('Enhanced User-journey');
    expect(Array.from(element.querySelectorAll('.step-title')).map(e => e.textContent)).toEqual(['Onboard & Align', 'Personalise & Learn']);
    expect(element.querySelectorAll('.step-points li').length).toBe(1);
    expect(element.querySelector('.step-icon img')!.getAttribute('src')).toBe('how_to_reg');
    expect((element.querySelector('.steps') as HTMLElement).style.getPropertyValue('--step-count')).toBe('2');
  });
});
