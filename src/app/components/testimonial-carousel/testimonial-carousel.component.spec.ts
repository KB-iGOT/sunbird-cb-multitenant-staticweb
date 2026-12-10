import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestimonialCarouselComponent } from './testimonial-carousel.component';

describe('TestimonialCarouselComponent', () => {
  let fixture: ComponentFixture<TestimonialCarouselComponent>;

  const item = (text: string, extra: any = {}) => ({ active: true, text, designation: 'Management Analyst', ...extra });
  const section = (count: number, styleData: any = { itemsPerPage: 4 }): any => ({
    sectionId: 'testimonials',
    sectionType: 'testimonialCarousel',
    title: 'Testimonials',
    titleImage: 'assets/images/quote-icon.svg',
    styleData,
    data: {
      sliderConfig: { showNavs: true, showProgressBar: true },
      items: Array.from({ length: count }, (_, i) => item(`Text ${i + 1}`)),
    },
  });

  const render = (config: any): HTMLElement => {
    TestBed.configureTestingModule({ imports: [TestimonialCarouselComponent] });
    fixture = TestBed.createComponent(TestimonialCarouselComponent);
    fixture.componentRef.setInput('section', config);
    fixture.detectChanges();
    return fixture.nativeElement;
  };

  it('shows one page of cards without controls when everything fits', () => {
    const element = render(section(4));

    expect(element.querySelectorAll('.testimonial').length).toBe(4);
    expect(element.querySelector('.controls')).toBeNull();
  });

  it('pages through the cards with the arrows and fills the progress bar', () => {
    const element = render(section(6));
    expect(element.querySelectorAll('.testimonial').length).toBe(4);
    expect((element.querySelector('.progress-fill') as HTMLElement).style.width).toBe('50%');

    (element.querySelectorAll('.nav-button')[1] as HTMLElement).click();
    fixture.detectChanges();
    expect(element.querySelectorAll('.testimonial').length).toBe(2);
    expect(element.querySelector('.bubble')!.textContent).toBe('Text 5');
    expect((element.querySelector('.progress-fill') as HTMLElement).style.width).toBe('100%');

    (element.querySelectorAll('.nav-button')[1] as HTMLElement).click();
    fixture.detectChanges();
    expect(element.querySelector('.bubble')!.textContent).toBe('Text 1');
  });

  it('skips inactive testimonials', () => {
    const config = section(2);
    config.data.items[0].active = false;

    expect(render(config).querySelectorAll('.testimonial').length).toBe(1);
  });

  it('shows the initials avatar in the configured colours', () => {
    const config = section(1);
    config.data.items[0] = item('Text', { initials: 'MA', avatarColor: '#E3EAF7', avatarTextColor: '#1E4BA0' });
    const avatar = render(config).querySelector('.avatar') as HTMLElement;

    expect(avatar.textContent!.trim()).toBe('MA');
    expect(avatar.style.color).toBe('rgb(30, 75, 160)');
  });

  it('builds initials from the name when none are given', () => {
    render(section(1));

    expect(fixture.componentInstance.initialsOf({ name: 'jane doe smith' })).toBe('JD');
  });

  it('shows the full text as a tooltip only when the bubble cuts it off', () => {
    const element = render(section(1));
    const bubble = element.querySelector('.bubble') as HTMLElement;
    const text = element.querySelector('.bubble-text') as HTMLElement;
    jest.spyOn(text, 'clientHeight', 'get').mockReturnValue(112);
    const scrollHeight = jest.spyOn(text, 'scrollHeight', 'get').mockReturnValue(112);

    bubble.dispatchEvent(new Event('mouseenter'));
    expect(bubble.hasAttribute('title')).toBe(false);

    scrollHeight.mockReturnValue(180);
    bubble.dispatchEvent(new Event('mouseenter'));
    expect(bubble.getAttribute('title')).toBe('Text 1');
  });

  it('marks avatars with more than two initials as compact', () => {
    const config = section(1);
    config.data.items[0] = item('Text', { initials: 'AHRM' });
    const avatar = render(config).querySelector('.avatar') as HTMLElement;

    expect(avatar.classList).toContain('avatar--compact');
  });
});
