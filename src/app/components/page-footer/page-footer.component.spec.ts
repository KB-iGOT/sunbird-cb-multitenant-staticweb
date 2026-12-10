import { PageFooterComponent } from './page-footer.component';

describe('PageFooterComponent', () => {
  let component: PageFooterComponent;

  const create = (footer: any, fallbackLogo = 'fallback.svg'): PageFooterComponent => {
    component = new PageFooterComponent();
    component.footer = footer;
    component.fallbackLogo = fallbackLogo;
    component.companyName = 'Karmayogi Bharat';
    component.ngOnChanges();
    return component;
  };

  it('keeps the active links with a label and the active social links with a url', () => {
    create({
      links: [{ label: 'About', url: '/about' }, { label: '' }, { label: 'Hidden', active: false }],
      socialLinks: [{ url: 'https://x.com' }, { url: '' }, { url: 'https://hidden.com', active: false }],
    });

    expect(component.links).toEqual([{ label: 'About', url: '/about' }]);
    expect(component.socialLinks).toEqual([{ url: 'https://x.com' }]);
  });

  it('uses the configured logo, the fallback logo, or none when the logo is off', () => {
    expect(create({ logo: { image: 'footer.svg' } }).logoImage).toBe('footer.svg');
    expect(create({ logo: {} }).logoImage).toBe('fallback.svg');
    expect(create({ logo: { image: '' } }).logoImage).toBe('fallback.svg');
    expect(create({ logo: { active: false, image: 'footer.svg' } }).logoImage).toBe('');
    expect(create({}).logoImage).toBe('');
  });

  it('renders an empty footer without a configuration', () => {
    create(null);

    expect(component.links).toEqual([]);
    expect(component.socialLinks).toEqual([]);
    expect(component.logoImage).toBe('');
    expect(component.imageStyle).toEqual({});
    expect(component.showImage).toBe(false);
    expect(component.getAlt).toBe('');
    expect(component.showContact).toBe(false);
    expect(component.copyright).toBe('');
  });

  describe('image', () => {
    it('is shown only when active and set', () => {
      expect(create({ image: { image: 'strip.png' } }).showImage).toBe(true);
      expect(create({ image: { active: false, image: 'strip.png' } }).showImage).toBe(false);
      expect(create({ image: {} }).showImage).toBe(false);
    });

    it('keeps its aspect ratio without a height', () => {
      expect(create({ image: { image: 'strip.png', height: 'abc' } }).imageStyle).toEqual({});
    });

    it('applies the configured height, fit and alignment', () => {
      create({ image: { image: 'strip.png', height: '80', fit: 'cover', align: 'left' } });

      expect(component.imageStyle).toEqual({
        height: '80px',
        'object-fit': 'cover',
        'object-position': 'left center',
      });
    });

    it('centres and contains the image when fit and align are missing or unknown', () => {
      expect(create({ image: { image: 'strip.png', height: 60 } }).imageStyle).toEqual({
        height: '60px',
        'object-fit': 'contain',
        'object-position': 'center center',
      });
      expect(create({ image: { image: 'strip.png', height: 60, align: 'diagonal' } }).imageStyle['object-position'])
        .toBe('center center');
    });

    describe('alt text', () => {
      it('is the configured alt when the image is active', () => {
        expect(create({ image: { image: 'strip.png', alt: 'Partner logos' } }).getAlt).toBe('Partner logos');
        expect(create({ image: { active: true, image: 'strip.png', alt: 'Partner logos' } }).getAlt)
          .toBe('Partner logos');
      });

      it('is empty when the image is inactive', () => {
        expect(create({ image: { active: false, image: 'strip.png', alt: 'Partner logos' } }).getAlt).toBe('');
      });

      it.each([
        ['missing', { image: 'strip.png' }],
        ['empty', { image: 'strip.png', alt: '' }],
        ['null', { image: 'strip.png', alt: null }],
      ])('is empty when the alt is %s', (_case, image) => {
        expect(create({ image }).getAlt).toBe('');
      });

      it('is empty without an image', () => {
        expect(create({}).getAlt).toBe('');
        expect(create({ image: null }).getAlt).toBe('');
      });
    });

    it('contains and centres the image when fit and align are empty', () => {
      expect(create({ image: { image: 'strip.png', height: 60, fit: '', align: '' } }).imageStyle).toEqual({
        height: '60px',
        'object-fit': 'contain',
        'object-position': 'center center',
      });
    });

    it.each([0, -10, ''])('keeps its aspect ratio for a height of %p', height => {
      expect(create({ image: { image: 'strip.png', height } }).imageStyle).toEqual({});
    });

    it('has no style when it is not shown', () => {
      expect(create({ image: { active: false, image: 'strip.png', height: 60 } }).imageStyle).toEqual({});
    });
  });

  describe('contact', () => {
    it.each([
      [{ phone: '123' }],
      [{ email: 'a@b.org' }],
      [{ address: 'Delhi' }],
    ])('is shown with any detail: %p', contact => {
      expect(create({ contact }).showContact).toBe(true);
    });

    it('is shown when one detail is set and the others are empty', () => {
      expect(create({ contact: { phone: '', email: 'a@b.org', address: '' } }).showContact).toBe(true);
    });

    it('is hidden when inactive or empty', () => {
      expect(create({ contact: { phone: '', email: '', address: '' } }).showContact).toBe(false);
      expect(create({ contact: { active: false, phone: '123' } }).showContact).toBe(false);
      expect(create({ contact: {} }).showContact).toBe(false);
      expect(create({}).showContact).toBe(false);
    });
  });

  describe('copyright', () => {
    it('is the configured text when active', () => {
      expect(create({ copyright: { text: '© 2026' } }).copyright).toBe('© 2026');
    });

    it('is empty when inactive or without text', () => {
      expect(create({ copyright: { active: false, text: '© 2026' } }).copyright).toBe('');
      expect(create({ copyright: {} }).copyright).toBe('');
      expect(create({}).copyright).toBe('');
    });
  });
});
