import { StepTimelineComponent } from './step-timeline.component';

describe('StepTimelineComponent', () => {
  let component: StepTimelineComponent;

  const create = (section: any): StepTimelineComponent => {
    component = new StepTimelineComponent();
    component.section = section;
    component.ngOnChanges();
    return component;
  };

  it('keeps the active steps and their active points with text', () => {
    create({
      sectionId: 'userJourney',
      sectionType: 'stepTimeline',
      data: {
        steps: [
          {
            active: true,
            title: 'Register',
            points: [{ text: 'Sign up' }, { active: false, text: 'Hidden' }, { text: '' }],
          },
          { active: false, title: 'Hidden step' },
          { title: 'Learn' },
        ],
      },
    });

    expect(component.steps.map(step => step.title)).toEqual(['Register', 'Learn']);
    expect(component.steps[0].points).toEqual([{ text: 'Sign up' }]);
    expect(component.steps[1].points).toEqual([]);
  });

  it('renders nothing without a section or steps', () => {
    expect(create(null).steps).toEqual([]);
    expect(create({ data: null }).steps).toEqual([]);
    expect(create({ data: {} }).steps).toEqual([]);
  });

  it('exposes the section style, or an empty one', () => {
    expect(create({ styleData: { backgroundColor: '#fff' } }).style).toEqual({ backgroundColor: '#fff' });
    expect(create({}).style).toEqual({});
    expect(create(null).style).toEqual({});
  });
});
