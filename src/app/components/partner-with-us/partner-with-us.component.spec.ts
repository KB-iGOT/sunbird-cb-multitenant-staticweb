import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InitService } from '../../services/init.service';
import { DEFAULT_PARTNER_BACKGROUND, PartnerWithUsComponent } from './partner-with-us.component';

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

  it('shows the email icon in the card', () => {
    create({ partnerWithUs: { tittle: 'Partner', description: ['Text'] } });

    expect(query('.partner-with-us__card .partner-with-us__icon img')?.getAttribute('src'))
      .toBe('assets/images/partner-with-us/email.svg');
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

  it('uses the configured background image', () => {
    const component = create({ partnerWithUs: { tittle: 'Partner', backgroundImage: '/assets/bg.png' } });

    expect(component.backgroundImage).toBe('url("/assets/bg.png")');
    expect(query('.partner-with-us__background')?.style.backgroundImage).toContain('/assets/bg.png');
  });

  it.each([
    ['none is configured', { tittle: 'Partner' }],
    ['the configured one is empty', { tittle: 'Partner', backgroundImage: '' }],
  ])('uses the bundled pattern when %s', (_case, partnerWithUs) => {
    const component = create({ partnerWithUs });

    expect(component.backgroundImage).toBe(`url("${DEFAULT_PARTNER_BACKGROUND}")`);
    expect(query('.partner-with-us__background')?.style.backgroundImage).toContain(DEFAULT_PARTNER_BACKGROUND);
  });
});
