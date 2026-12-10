import { HeroBannerComponent } from './hero-banner.component';
import { SectionBadgeComponent } from '../section-badge/section-badge.component';

jest.mock('@sunbird-cb/consumption', () => ({ SlidersLibModule: jest.fn() }));

describe('HeroBannerComponent', () => {
  let component: HeroBannerComponent;

  const create = (section: any): HeroBannerComponent => {
    component = new HeroBannerComponent();
    component.section = section;
    component.ngOnChanges();
    return component;
  };

  const section = (data: any = {}, styleData: any = {}): any => ({
    sectionId: 'hero',
    sectionType: 'heroBanner',
    styleData,
    data,
  });

  it('keeps the active slides and fills missing banner sizes from the largest one', () => {
    create(section({
      sliderData: {
        styleData: { height: 400 },
        sliders: [
          { title: 'One', banners: { l: '/l.png', xs: '/xs.png' } },
          { title: 'Hidden', active: false, banners: { xl: '/xl.png' } },
          { title: 'Two', banners: {} },
          { title: 'Three' },
        ],
      },
    }));

    expect(component.sliders.map(slide => slide.title)).toEqual(['One', 'Two', 'Three']);
    expect(component.sliders[0].banners).toEqual({
      xs: '/xs.png',
      s: '/l.png',
      m: '/l.png',
      l: '/l.png',
      xl: '/l.png',
      xxl: '/l.png',
    });
    expect(component.sliders[1].banners).toEqual({});
    expect(component.sliders[2].banners).toEqual({});
    expect(component.sliderStyle).toEqual({ height: 400 });
  });

  it.each([
    ['xl', { xl: '/xl.png' }],
    ['m', { m: '/m.png' }],
    ['s', { s: '/s.png' }],
    ['xxl', { xxl: '/xxl.png' }],
  ])('falls back to the %s banner', (size, banners) => {
    create(section({ sliderData: { sliders: [{ banners }] } }));

    expect(component.sliders[0].banners.xs).toBe(`/${size}.png`);
    expect(component.sliders[0].banners.xxl).toBe(`/${size}.png`);
  });

  it('treats empty banner urls as missing, both for the fallback and the sizes it fills', () => {
    create(section({ sliderData: { sliders: [{ banners: { xl: '', l: '/l.png', m: '' } }] } }));

    expect(component.sliders[0].banners).toEqual({
      xs: '/l.png', s: '/l.png', m: '/l.png', l: '/l.png', xl: '/l.png', xxl: '/l.png',
    });
  });

  it('shows no slides when the slider is inactive', () => {
    create(section({ sliderData: { active: false, sliders: [{ banners: { xl: '/xl.png' } }] } }));

    expect(component.sliders).toEqual([]);
  });

  it('handles a slider without slides or style', () => {
    create(section({ sliderData: {} }));

    expect(component.sliders).toEqual([]);
    expect(component.sliderStyle).toEqual({});
  });

  it('keeps the active statistics', () => {
    create(section({ statistics: [{ value: '10', label: 'A' }, { value: '20', label: 'B', active: false }] }));

    expect(component.statistics).toEqual([{ value: '10', label: 'A' }]);
  });

  it('renders nothing without a section', () => {
    create(null);

    expect(component.sliders).toEqual([]);
    expect(component.sliderStyle).toEqual({});
    expect(component.statistics).toEqual([]);
    expect(component.style).toEqual({});
  });

  it('exposes the section style', () => {
    expect(create(section({}, { textColor: '#fff' })).style).toEqual({ textColor: '#fff' });
  });
});

describe('SectionBadgeComponent', () => {
  it('has no badge by default and keeps the badge it is given', () => {
    const badge = new SectionBadgeComponent();
    expect(badge.badge).toBeNull();

    badge.badge = { active: true, text: 'NEW' };
    expect(badge.badge).toEqual({ active: true, text: 'NEW' });
  });
});
