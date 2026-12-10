import { ImageCollageTextComponent } from './image-collage-text.component';

describe('ImageCollageTextComponent', () => {
  let component: ImageCollageTextComponent;

  const create = (section: any): ImageCollageTextComponent => {
    component = new ImageCollageTextComponent();
    component.section = section;
    component.ngOnChanges();
    return component;
  };

  const section = (data: any = {}, styleData: any = {}): any => ({
    sectionId: 'about',
    sectionType: 'imageCollageWithText',
    styleData,
    data,
  });

  it('keeps at most three active images and places them left, center and right in order', () => {
    create(section({
      images: [
        { url: 'a.png' },
        { url: 'hidden.png', active: false },
        { url: 'b.png', position: 'diagonal' },
        { url: 'c.png' },
        { url: 'd.png' },
      ],
    }));

    expect(component.images.map(image => image.url)).toEqual(['a.png', 'b.png', 'c.png']);
    expect(component.images.map(image => image.position)).toEqual(['left', 'center', 'right']);
  });

  it('keeps a valid configured position', () => {
    create(section({ images: [{ url: 'a.png', position: 'right' }] }));

    expect(component.images[0].position).toBe('right');
  });

  it('draws rounded, square and rectangle shapes as rounded rectangles, anything else as an oval', () => {
    create(section({
      images: [{ shape: 'Rounded' }, { shape: 'circle' }, {}],
    }));

    expect(component.images.map(image => image.rounded)).toEqual([true, false, false]);
  });

  it('keeps active paragraphs with text and an active highlight with text', () => {
    create(section({
      paragraphs: [{ text: 'One' }, { text: '' }, { text: 'Hidden', active: false }],
      highlightText: { text: 'Highlight' },
    }));

    expect(component.paragraphs).toEqual([{ text: 'One' }]);
    expect(component.highlight).toEqual({ text: 'Highlight' });
  });

  it.each([
    ['missing', undefined],
    ['inactive', { active: false, text: 'x' }],
    ['empty', { text: '' }],
  ])('has no highlight when it is %s', (_case, highlightText) => {
    expect(create(section({ highlightText })).highlight).toBeNull();
  });

  it('renders nothing without a section', () => {
    create(null);

    expect(component.images).toEqual([]);
    expect(component.paragraphs).toEqual([]);
    expect(component.highlight).toBeNull();
    expect(component.data).toEqual({});
    expect(component.style).toEqual({});
    expect(component.showCta).toBe(false);
  });

  it('exposes the section data and style', () => {
    create(section({ title: 'About' }, { backgroundColor: '#fff' }));

    expect(component.data).toEqual({ title: 'About' });
    expect(component.style).toEqual({ backgroundColor: '#fff' });
  });

  it('shows the call to action only with a link that is not switched off', () => {
    expect(create(section({ ctaLink: '/join' })).showCta).toBe(true);
    expect(create(section({ ctaLink: '/join', activeCTAlink: true })).showCta).toBe(true);
    expect(create(section({ ctaLink: '/join', activeCTAlink: false })).showCta).toBe(false);
    expect(create(section({})).showCta).toBe(false);
  });
});
