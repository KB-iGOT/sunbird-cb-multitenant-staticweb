import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SectionBadgeComponent } from '../section-badge/section-badge.component';
import { HeroBannerComponent } from './hero-banner.component';

@Component({ selector: 'sb-uic-sliders', standalone: true, template: '' })
class SlidersStubComponent {
  @Input() widgetData: any;
  @Input() styleData: any;
}

describe('HeroBannerComponent', () => {
  let fixture: ComponentFixture<HeroBannerComponent>;

  const section = (): any => ({
    sectionId: 'hero',
    sectionType: 'heroBanner',
    badge: { active: true, text: 'MADE IN INDIA' },
    title: 'Line one\nLine two',
    description: 'Description',
    descriptionActive: true,
    styleData: { backgroundColor: '#0C1F45', bottomShape: 'wave', bottomShapeColor: '#F2F5FA' },
    data: {
      sliderData: {
        active: true,
        styleData: { arrowsPlacement: 'bottom-right' },
        sliders: [
          { active: true, banners: { xl: 'a.webp' } },
          { active: false, banners: { xl: 'b.webp' } },
          { active: true, banners: { m: 'c.webp', xl: 'c-xl.webp' } },
        ],
      },
      statistics: [
        { value: '20 Million+', label: 'Registered Users', active: true },
        { value: 'x', label: 'Hidden', active: false },
      ],
    },
  });

  const render = (config: any): HTMLElement => {
    TestBed.configureTestingModule({ imports: [HeroBannerComponent] });
    TestBed.overrideComponent(HeroBannerComponent, {
      set: { imports: [CommonModule, SectionBadgeComponent, SlidersStubComponent] },
    });
    fixture = TestBed.createComponent(HeroBannerComponent);
    fixture.componentRef.setInput('section', config);
    fixture.detectChanges();
    return fixture.nativeElement;
  };

  it('renders the badge, title and description', () => {
    const element = render(section());

    expect(element.querySelector('.section-badge')!.textContent).toContain('MADE IN INDIA');
    expect(element.querySelector('.hero-title')!.textContent).toBe('Line one\nLine two');
    expect(element.querySelector('.hero-description')!.textContent!.trim()).toBe('Description');
  });

  it('passes the active slides to the slider, every banner size filled', () => {
    render(section());
    const slider = fixture.debugElement.query(debug => debug.name === 'sb-uic-sliders').componentInstance;

    expect(slider.widgetData.length).toBe(2);
    expect(slider.widgetData[0].banners).toEqual({ xs: 'a.webp', s: 'a.webp', m: 'a.webp', l: 'a.webp', xl: 'a.webp', xxl: 'a.webp' });
    expect(slider.widgetData[1].banners.m).toBe('c.webp');
    expect(slider.widgetData[1].banners.xs).toBe('c-xl.webp');
    expect(slider.styleData).toEqual({ arrowsPlacement: 'bottom-right' });
  });

  it('does not change the configuration it was given', () => {
    const config = section();
    render(config);

    expect(config.data.sliderData.sliders[0].banners).toEqual({ xl: 'a.webp' });
  });

  it('renders the active statistics and the wave', () => {
    const element = render(section());

    expect(element.querySelectorAll('.stat-counter').length).toBe(1);
    expect(element.querySelector('.stat-value')!.textContent).toBe('20 Million+');
    expect(element.querySelector('.hero-wave path')!.getAttribute('fill')).toBe('#F2F5FA');
  });

  it('hides the slider when it is inactive', () => {
    const config = section();
    config.data.sliderData.active = false;

    expect(render(config).querySelector('sb-uic-sliders')).toBeNull();
  });
});
