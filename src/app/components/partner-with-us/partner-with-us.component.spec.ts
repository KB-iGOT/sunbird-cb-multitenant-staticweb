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

  it('renders the title as the page heading and one paragraph per description entry in the card', () => {
    const component = create({
      partnerWithUs: { tittle: 'Partner With US', description: ['First line', 'Second line'] },
    });

    expect(component.title).toBe('Partner With US');
    expect(component.descriptions).toEqual(['First line', 'Second line']);
    expect(query('h1.partner-with-us__title')?.textContent?.trim()).toBe('Partner With US');
    expect(query('.partner-with-us__card .partner-with-us__title')).toBeNull();
    expect(queryAll('.partner-with-us__card .partner-with-us__description').map(p => p.textContent?.trim()))
      .toEqual(['First line', 'Second line']);
  });

  it('shows the configured email icon in the card', () => {
    const component = create({ partnerWithUs: { tittle: 'Partner', description: ['Text'], emailIcon: EMAIL_ICON } });

    expect(component.emailIcon).toBe(EMAIL_ICON);
    expect(query('.partner-with-us__card .partner-with-us__icon img')?.getAttribute('src')).toBe(EMAIL_ICON);
  });

  it.each([
    ['missing', {}],
    ['empty', { emailIcon: '' }],
  ])('shows no icon when the email icon is %s', (_case, icon) => {
    const component = create({ partnerWithUs: { tittle: 'Partner', description: ['Text'], ...icon } });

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

  it('skips empty, blank and non-string description entries', () => {
    const component = create({
      partnerWithUs: { tittle: 'Partner', description: ['', '  ', null, 42, 'Kept'] },
    });

    expect(component.descriptions).toEqual(['Kept']);
    expect(queryAll('.partner-with-us__description')).toHaveLength(1);
  });

  it('ignores a description that is not a list', () => {
    expect(create({ partnerWithUs: { tittle: 'Partner', description: 'text' } }).descriptions).toEqual([]);
  });

  it('renders the card without a title when only descriptions are configured', () => {
    create({ partnerWithUs: { description: ['Only text'] } });

    expect(query('.partner-with-us__card')).not.toBeNull();
    expect(query('.partner-with-us__title')).toBeNull();
  });

  it('hides the title and the card when the block has no content', () => {
    create({ partnerWithUs: { tittle: '', description: ['', ''] } });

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
