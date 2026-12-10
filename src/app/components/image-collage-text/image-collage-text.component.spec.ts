import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImageCollageTextComponent } from './image-collage-text.component';

describe('ImageCollageTextComponent', () => {
  let fixture: ComponentFixture<ImageCollageTextComponent>;

  const render = (data: any, styleData: any = {}): HTMLElement => {
    TestBed.configureTestingModule({ imports: [ImageCollageTextComponent] });
    fixture = TestBed.createComponent(ImageCollageTextComponent);
    fixture.componentRef.setInput('section', {
      sectionId: 'about',
      sectionType: 'imageCollageWithText',
      badge: { active: true, text: 'Why DPI?' },
      title: 'A Shared Digital Foundation',
      styleData,
      data,
    });
    fixture.detectChanges();
    return fixture.nativeElement;
  };

  it('renders the paragraphs, highlight and images in their positions', () => {
    const element = render({
      paragraphs: [{ active: true, text: 'First' }, { active: false, text: 'Hidden' }, { active: true, text: 'Second' }],
      highlightText: { active: true, text: 'Proven in India.' },
      images: [
        { active: true, url: '1.jpg', position: 'left' },
        { active: true, url: '2.jpg', position: 'center' },
        { active: true, url: '3.jpg' },
      ],
    });

    expect(element.querySelector('.section-title')!.textContent).toBe('A Shared Digital Foundation');
    expect(element.querySelector('.highlight-text')!.textContent).toBe('Proven in India.');
    expect(element.textContent).not.toContain('Hidden');
    const images = Array.from(element.querySelectorAll('.collage-image'));
    expect(images.map(image => image.className.match(/pos-(\w+)/)![1])).toEqual(['left', 'center', 'right']);
  });

  it('draws the photos as tall ovals, or rounded rectangles when asked', () => {
    const element = render({
      images: [
        { active: true, url: '1.jpg', shape: 'circle' },
        { active: true, url: '2.jpg', shape: 'rounded' },
        { active: true, url: '3.jpg', caption: 'Training' },
      ],
    });
    const images = Array.from(element.querySelectorAll('.collage-image'));

    expect(images.map(image => image.classList.contains('shape-rounded'))).toEqual([false, true, false]);
    expect(images[2].querySelector('.collage-caption')!.textContent).toBe('Training');
  });

  it('puts the collage on the right when configured', () => {
    const element = render({ images: [{ active: true, url: '1.jpg' }] }, { imagePosition: 'right' });

    expect(element.querySelector('.collage-grid')!.classList).toContain('images-right');
  });

  it('shows the call to action only when it is enabled', () => {
    let element = render({ ctaLink: 'https://a.org', ctaText: 'Know more', activeCTAlink: false });
    expect(element.querySelector('.custom-program-btn')).toBeNull();

    TestBed.resetTestingModule();
    element = render({ ctaLink: 'https://a.org', ctaText: 'Know more', activeCTAlink: true });
    expect(element.querySelector('.custom-program-btn')!.getAttribute('href')).toBe('https://a.org');
  });
});
