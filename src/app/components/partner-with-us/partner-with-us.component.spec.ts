import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InitService } from '../../services/init.service';
import { PartnerWithUsComponent } from './partner-with-us.component';

const BACKGROUND_CLIP = 'https://portal.example.org/content-store/orgStore/1/background-clip.svg';
const EMAIL_ICON = 'https://portal.example.org/content-store/orgStore/1/email.svg';

describe('PartnerWithUsComponent', () => {
  let fixture: ComponentFixture<PartnerWithUsComponent>;

  const create = (configDetails: any): PartnerWithUsComponent => {
    TestBed.configureTestingModule({
      imports: [PartnerWithUsComponent],
      providers: [{ provide: InitService, useValue: { configDetails } }],
    });
    fixture = TestBed.createComponent(PartnerWithUsComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  const query = (selector: string): HTMLElement | null => fixture.nativeElement.querySelector(selector);
  const queryAll = (selector: string): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll(selector));

  it('renders the title as the page heading and one span per description entry in the card', () => {
    const component = create({
      partnerWithUs: {
        tittle: 'Partner With US',
        description: [{ text: 'First line', class: '' }, { text: 'Second line', class: '' }],
      },
    });

    expect(component.title).toBe('Partner With US');
    expect(component.descriptions).toEqual([{ text: 'First line', class: '' }, { text: 'Second line', class: '' }]);
    expect(query('h1.partner-with-us__title')?.textContent?.trim()).toBe('Partner With US');
    expect(query('.partner-with-us__card .partner-with-us__title')).toBeNull();
    const lines = queryAll('.partner-with-us__card .partner-with-us__description');
    expect(lines.map(line => line.tagName)).toEqual(['SPAN', 'SPAN']);
    expect(lines.map(line => line.textContent?.trim())).toEqual(['First line', 'Second line']);
  });

  it('adds the configured class to its line, next to the base class', () => {
    const component = create({
      partnerWithUs: {
        description: [{ text: 'Rakesh Verma', class: 'font-bold mt-4' }, { text: 'Karmayogi Bharat', class: '' }],
      },
    });

    expect(component.descriptions[0].class).toBe('font-bold mt-4');
    const [named, plain] = queryAll('.partner-with-us__description');
    expect(Array.from(named.classList)).toEqual(['partner-with-us__description', 'font-bold', 'mt-4']);
    expect(Array.from(plain.classList)).toEqual(['partner-with-us__description']);
  });

  it.each([
    ['missing', { text: 'Line' }],
    ['not a string', { text: 'Line', class: 7 }],
    ['blank', { text: 'Line', class: '   ' }],
  ])('adds no extra class when the class is %s', (_case, entry) => {
    const component = create({ partnerWithUs: { description: [entry] } });

    expect(component.descriptions).toEqual([{ text: 'Line', class: '' }]);
    expect(Array.from(query('.partner-with-us__description')!.classList)).toEqual(['partner-with-us__description']);
  });

  it('still accepts plain string entries', () => {
    const component = create({ partnerWithUs: { description: ['Plain line', { text: 'Object line', class: 'x' }] } });

    expect(component.descriptions).toEqual([{ text: 'Plain line', class: '' }, { text: 'Object line', class: 'x' }]);
    expect(queryAll('.partner-with-us__description').map(line => line.textContent?.trim()))
      .toEqual(['Plain line', 'Object line']);
  });

  it('shows the configured email icon in the card', () => {
    const component = create({ partnerWithUs: { tittle: 'Partner', description: [{ text: 'Text', class: '' }], emailIcon: EMAIL_ICON } });

    expect(component.emailIcon).toBe(EMAIL_ICON);
    expect(query('.partner-with-us__card .partner-with-us__icon img')?.getAttribute('src')).toBe(EMAIL_ICON);
  });

  it.each([
    ['missing', {}],
    ['empty', { emailIcon: '' }],
  ])('shows no icon when the email icon is %s', (_case, icon) => {
    const component = create({ partnerWithUs: { tittle: 'Partner', description: [{ text: 'Text', class: '' }], ...icon } });

    expect(component.emailIcon).toBe('');
    expect(query('.partner-with-us__icon')).toBeNull();
    expect(query('.partner-with-us__card')).not.toBeNull();
  });

  it('shows the title without a card when there is no description', () => {
    create({ partnerWithUs: { tittle: 'Partner', description: [] } });

    expect(query('.partner-with-us__title')).not.toBeNull();
    expect(query('.partner-with-us__card')).toBeNull();
  });

  it('accepts `title` when `tittle` is missing', () => {
    expect(create({ partnerWithUs: { title: 'Partner' } }).title).toBe('Partner');
  });

  it('prefers `tittle` over `title`', () => {
    expect(create({ partnerWithUs: { tittle: 'Configured', title: 'Other' } }).title).toBe('Configured');
  });

  it('skips entries without text', () => {
    const component = create({
      partnerWithUs: {
        tittle: 'Partner',
        description: [
          '', '  ', null, 42,
          {}, { class: 'x' }, { text: '' }, { text: '  ', class: 'x' }, { text: 5 },
          { text: 'Kept', class: '' },
        ],
      },
    });

    expect(component.descriptions).toEqual([{ text: 'Kept', class: '' }]);
    expect(queryAll('.partner-with-us__description')).toHaveLength(1);
  });

  it('ignores a description that is not a list', () => {
    expect(create({ partnerWithUs: { tittle: 'Partner', description: 'text' } }).descriptions).toEqual([]);
  });

  it('renders the card without a title when only descriptions are configured', () => {
    create({ partnerWithUs: { description: [{ text: 'Only text', class: '' }] } });

    expect(query('.partner-with-us__card')).not.toBeNull();
    expect(query('.partner-with-us__title')).toBeNull();
  });

  it('hides the title and the card when the block has no content', () => {
    create({ partnerWithUs: { tittle: '', description: [{ text: '', class: '' }, { text: '', class: '' }] } });

    expect(query('.partner-with-us__title')).toBeNull();
    expect(query('.partner-with-us__card')).toBeNull();
  });

  it('hides the card when the block is missing', () => {
    const component = create({});

    expect(component.title).toBe('');
    expect(component.descriptions).toEqual([]);
    expect(query('.partner-with-us__card')).toBeNull();
  });

  it('hides the card when the configuration is not loaded', () => {
    create(null);

    expect(query('.partner-with-us__card')).toBeNull();
  });

  it('uses the configured background clip as the background pattern', () => {
    const component = create({ partnerWithUs: { tittle: 'Partner', backgroundClip: BACKGROUND_CLIP } });

    expect(component.backgroundImage).toBe(`url("${BACKGROUND_CLIP}")`);
    expect(query('.partner-with-us__background')?.style.backgroundImage).toContain(BACKGROUND_CLIP);
  });

  it.each([
    ['missing', { tittle: 'Partner' }],
    ['empty', { tittle: 'Partner', backgroundClip: '' }],
  ])('sets no background pattern when the background clip is %s', (_case, partnerWithUs) => {
    const component = create({ partnerWithUs });

    expect(component.backgroundImage).toBe('');
    expect(query('.partner-with-us__background')?.style.backgroundImage).toBe('');
  });
});
