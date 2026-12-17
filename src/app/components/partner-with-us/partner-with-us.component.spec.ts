import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Clipboard } from '@angular/cdk/clipboard';
import { MatSnackBar } from '@angular/material/snack-bar';
import { InitService } from '../../services/init.service';
import {
  DEFAULT_COPY_EMAIL_LABEL,
  DEFAULT_EMAIL_COPIED_MESSAGE,
  PartnerWithUsComponent,
} from './partner-with-us.component';

const BACKGROUND_CLIP = 'https://portal.example.org/content-store/orgStore/1/background-clip.svg';
const EMAIL_ICON = 'https://portal.example.org/content-store/orgStore/1/email.svg';

/** Made-up content shaped like the form configuration. */
const FULL_DESCRIPTION = [
  { text: 'Intro one', class: '' },
  { text: 'Intro two', class: 'mt-4' },
  { text: 'Intro three', class: '' },
  { text: 'To reach us, write to:', class: '' },
  { text: 'Sample Person', class: '' },
  { text: 'Sample Role', class: '' },
  { text: 'Sample Organisation', class: '' },
  { text: 'partners@example.org', class: '' },
];

describe('PartnerWithUsComponent', () => {
  let fixture: ComponentFixture<PartnerWithUsComponent>;
  let snackBar: { open: jest.Mock };
  let clipboard: { copy: jest.Mock };
  const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

  const setAsyncClipboard = (value: unknown) => {
    Object.defineProperty(navigator, 'clipboard', { value, configurable: true });
  };

  beforeEach(() => {
    snackBar = { open: jest.fn() };
    clipboard = { copy: jest.fn(() => true) };
    setAsyncClipboard(undefined);
  });

  afterEach(() => {
    if (originalClipboard) {
      Object.defineProperty(navigator, 'clipboard', originalClipboard);
    } else {
      delete (navigator as any).clipboard;
    }
  });

  const create = (configDetails: any): PartnerWithUsComponent => {
    TestBed.configureTestingModule({
      imports: [PartnerWithUsComponent],
      providers: [{ provide: InitService, useValue: { configDetails } }],
    });
    // MatSnackBar is provided by MatSnackBarModule, which the component imports
    TestBed.overrideProvider(MatSnackBar, { useValue: snackBar });
    TestBed.overrideProvider(Clipboard, { useValue: clipboard });
    fixture = TestBed.createComponent(PartnerWithUsComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  const query = (selector: string): HTMLElement | null => fixture.nativeElement.querySelector(selector);
  const queryAll = (selector: string): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll(selector));
  const texts = (selector: string): (string | undefined)[] => queryAll(selector).map(el => el.textContent?.trim());

  describe('layout', () => {
    it('shows the title and the first line in the hero', () => {
      const component = create({ partnerWithUs: { tittle: 'Partner With US', description: FULL_DESCRIPTION } });

      expect(component.title).toBe('Partner With US');
      expect(component.lead).toEqual({ text: 'Intro one', class: '' });
      expect(query('.partner-with-us__hero h1.partner-with-us__title')?.textContent?.trim()).toBe('Partner With US');
      expect(query('.partner-with-us__hero .partner-with-us__lead')?.textContent?.trim()).toBe('Intro one');
    });

    it('puts everything in one card: the other introduction lines on top, then the contact details', () => {
      const component = create({ partnerWithUs: { tittle: 'Partner', description: FULL_DESCRIPTION } });

      expect(component.paragraphs.map(line => line.text)).toEqual(['Intro two', 'Intro three']);
      expect(queryAll('.partner-with-us__card').length).toBe(1);
      expect(texts('.partner-with-us__card .partner-with-us__intro .partner-with-us__paragraph')).toEqual(['Intro two', 'Intro three']);
      const sections = Array.from(query('.partner-with-us__card')!.children).map(child => child.className);
      expect(sections).toEqual(['partner-with-us__intro', 'partner-with-us__contact-section']);
    });

    it('puts the heading beside the icon', () => {
      create({ partnerWithUs: { description: FULL_DESCRIPTION } });

      const header = query('.partner-with-us__contact-section .partner-with-us__card-header');
      expect(Array.from(header!.children).map(child => child.classList[0]))
        .toEqual(['partner-with-us__icon', 'partner-with-us__card-heading']);
    });

    it('heads the card with the line ending with ":" and lists the lines after it', () => {
      const component = create({ partnerWithUs: { tittle: 'Partner', description: FULL_DESCRIPTION } });

      expect(component.contactHeading).toEqual({ text: 'To reach us, write to:', class: '' });
      expect(query('.partner-with-us__card h2.partner-with-us__card-heading')?.textContent?.trim()).toBe('To reach us, write to:');
      expect(texts('.partner-with-us__card .partner-with-us__contact'))
        .toEqual(['Sample Person', 'Sample Role', 'Sample Organisation', 'partners@example.org']);
    });

    it('makes the first contact line the name and the email a copy button', () => {
      const component = create({ partnerWithUs: { description: FULL_DESCRIPTION } });

      expect(component.contacts.map(line => line.email)).toEqual(['', '', '', 'partners@example.org']);
      const lines = queryAll('.partner-with-us__contact');
      expect(lines.map(line => line.classList.contains('partner-with-us__contact--name'))).toEqual([true, false, false, false]);
      const button = query('.partner-with-us__contact--email button.partner-with-us__email');
      expect(button?.textContent?.trim()).toBe('partners@example.org');
      expect(button?.querySelector('svg.partner-with-us__copy-icon')).not.toBeNull();
      expect(query('a[href^="mailto:"]')).toBeNull();
    });

    it('shows every line as a paragraph and no contact details when no line ends with ":"', () => {
      const component = create({ partnerWithUs: { tittle: 'Partner', description: ['One', 'Two', 'Three'] } });

      expect(component.contactHeading).toBeNull();
      expect(component.contacts).toEqual([]);
      expect(component.hasContactCard).toBe(false);
      expect(query('.partner-with-us__lead')?.textContent?.trim()).toBe('One');
      expect(texts('.partner-with-us__card .partner-with-us__paragraph')).toEqual(['Two', 'Three']);
      expect(query('.partner-with-us__contact-section')).toBeNull();
      expect(query('.partner-with-us__icon')).toBeNull();
    });

    it('shows only the contact details in the card when the contact heading follows the first line', () => {
      create({ partnerWithUs: { tittle: 'Partner', description: ['Intro', 'Write to:', 'Sample Person'] } });

      expect(query('.partner-with-us__lead')?.textContent?.trim()).toBe('Intro');
      expect(query('.partner-with-us__intro')).toBeNull();
      expect(query('.partner-with-us__card .partner-with-us__contact-section')).not.toBeNull();
    });

    it('shows the card without a heading or lead when the first line starts the contacts', () => {
      const component = create({ partnerWithUs: { description: ['Write to:', 'partners@example.org'] } });

      expect(component.lead).toBeNull();
      expect(query('.partner-with-us__hero')).toBeNull();
      expect(query('.partner-with-us__card-heading')?.textContent?.trim()).toBe('Write to:');
      expect(query('.partner-with-us__email')).not.toBeNull();
    });

    it('shows the card heading without contact lines when nothing follows it', () => {
      const component = create({ partnerWithUs: { description: ['Intro', 'Write to:'] } });

      expect(component.hasContactCard).toBe(true);
      expect(query('.partner-with-us__card-heading')).not.toBeNull();
      expect(query('.partner-with-us__contacts')).toBeNull();
    });

    it('keeps every line in order in descriptions', () => {
      const component = create({ partnerWithUs: { description: FULL_DESCRIPTION } });

      expect(component.descriptions).toEqual(FULL_DESCRIPTION);
    });
  });

  describe('line classes', () => {
    it('adds the configured class to its line, next to the base classes', () => {
      create({
        partnerWithUs: {
          description: [
            { text: 'Lead', class: 'lead-x' },
            { text: 'Body', class: 'font-bold mt-4' },
            { text: 'Write to:', class: 'heading-x' },
            { text: 'Sample Person', class: 'name-x' },
            { text: 'partners@example.org', class: 'mail-x' },
          ],
        },
      });

      expect(query('.partner-with-us__lead')?.classList).toContain('lead-x');
      expect(Array.from(query('.partner-with-us__paragraph')!.classList))
        .toEqual(['partner-with-us__paragraph', 'partner-with-us__description', 'font-bold', 'mt-4']);
      expect(query('.partner-with-us__card-heading')?.classList).toContain('heading-x');
      expect(query('.partner-with-us__contact--name')?.classList).toContain('name-x');
      expect(query('.partner-with-us__contact--email')?.classList).toContain('mail-x');
    });

    it.each([
      ['missing', { text: 'Line' }],
      ['not a string', { text: 'Line', class: 7 }],
      ['blank', { text: 'Line', class: '   ' }],
    ])('adds no extra class when the class is %s', (_case, entry) => {
      const component = create({ partnerWithUs: { description: ['Lead', entry] } });

      expect(component.paragraphs).toEqual([{ text: 'Line', class: '' }]);
      expect(Array.from(query('.partner-with-us__paragraph')!.classList))
        .toEqual(['partner-with-us__paragraph', 'partner-with-us__description']);
    });
  });

  describe('description entries', () => {
    it('still accepts plain string entries', () => {
      const component = create({ partnerWithUs: { description: ['Plain line', { text: 'Object line', class: 'x' }] } });

      expect(component.descriptions).toEqual([{ text: 'Plain line', class: '' }, { text: 'Object line', class: 'x' }]);
      expect(texts('.partner-with-us__description')).toEqual(['Plain line', 'Object line']);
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
      const component = create({ partnerWithUs: { tittle: 'Partner', description: 'text' } });

      expect(component.descriptions).toEqual([]);
      expect(component.lead).toBeNull();
    });
  });

  describe('title', () => {
    it('accepts `title` when `tittle` is missing', () => {
      expect(create({ partnerWithUs: { title: 'Partner' } }).title).toBe('Partner');
    });

    it('prefers `tittle` over `title`', () => {
      expect(create({ partnerWithUs: { tittle: 'Configured', title: 'Other' } }).title).toBe('Configured');
    });

    it('shows the hero with only the title when there is no description', () => {
      create({ partnerWithUs: { tittle: 'Partner', description: [] } });

      expect(query('.partner-with-us__title')).not.toBeNull();
      expect(query('.partner-with-us__lead')).toBeNull();
      expect(query('.partner-with-us__content')).toBeNull();
    });

    it('shows the hero without a title when only descriptions are configured', () => {
      create({ partnerWithUs: { description: ['Only text'] } });

      expect(query('.partner-with-us__hero')).not.toBeNull();
      expect(query('.partner-with-us__title')).toBeNull();
    });
  });

  describe('empty configuration', () => {
    it('shows nothing when the block has no content', () => {
      create({ partnerWithUs: { tittle: '', description: [{ text: '', class: '' }, { text: '', class: '' }] } });

      expect(query('.partner-with-us__hero')).toBeNull();
      expect(query('.partner-with-us__content')).toBeNull();
    });

    it('shows nothing when the block is missing', () => {
      const component = create({});

      expect(component.title).toBe('');
      expect(component.descriptions).toEqual([]);
      expect(query('.partner-with-us__hero')).toBeNull();
      expect(query('.partner-with-us__card')).toBeNull();
    });

    it('shows nothing when the configuration is not loaded', () => {
      create(null);

      expect(query('.partner-with-us__hero')).toBeNull();
      expect(query('.partner-with-us__card')).toBeNull();
    });
  });

  describe('email in a contact line', () => {
    it.each([
      ['the whole line', 'partners@example.org', '', 'partners@example.org', ''],
      ['in brackets', '(Email: partners@example.org)', '(Email: ', 'partners@example.org', ')'],
      ['ending a sentence', 'Write to partners@example.org.', 'Write to ', 'partners@example.org', '.'],
      ['with a sub-domain', 'Mail: first.last@mail.example.org, today', 'Mail: ', 'first.last@mail.example.org', ', today'],
    ])('finds the address when it is %s', (_case, text, before, email, after) => {
      const component = create({ partnerWithUs: { description: ['Write to:', text] } });

      expect(component.contacts).toEqual([{ text, class: '', before, email, after }]);
      expect(query('.partner-with-us__contact--email')?.textContent?.trim()).toBe(text);
      expect(query('.partner-with-us__email-text')?.textContent).toBe(email);
    });

    it.each([
      ['no @', 'Sample Person'],
      ['no domain', 'name@'],
      ['no dot in the domain', 'name@localhost'],
    ])('keeps a plain line when the text has %s', (_case, text) => {
      const component = create({ partnerWithUs: { description: ['Write to:', text] } });

      expect(component.contacts[0].email).toBe('');
      expect(query('.partner-with-us__email')).toBeNull();
    });

    it('labels the copy button with the default label', () => {
      const component = create({ partnerWithUs: { description: ['Write to:', 'partners@example.org'] } });

      expect(component.copyEmailLabel).toBe(DEFAULT_COPY_EMAIL_LABEL);
      const button = query('.partner-with-us__email');
      expect(button?.getAttribute('title')).toBe(DEFAULT_COPY_EMAIL_LABEL);
      expect(button?.getAttribute('aria-label')).toBe(`${DEFAULT_COPY_EMAIL_LABEL}: partners@example.org`);
    });

    it('labels the copy button with the configured label', () => {
      create({ partnerWithUs: { description: ['Write to:', 'partners@example.org'], copyEmailLabel: ' Copy address ' } });

      const button = query('.partner-with-us__email');
      expect(button?.getAttribute('title')).toBe('Copy address');
      expect(button?.getAttribute('aria-label')).toBe('Copy address: partners@example.org');
    });
  });

  describe('copying the email', () => {
    const CONFIG = { partnerWithUs: { description: ['Write to:', '(Email: partners@example.org)'] } };
    const flush = () => new Promise(resolve => setTimeout(resolve));
    const click = () => (query('.partner-with-us__email') as HTMLButtonElement).click();

    it('copies the address and shows the default message', async () => {
      const writeText = jest.fn(() => Promise.resolve());
      setAsyncClipboard({ writeText });
      const component = create(CONFIG);

      click();
      await flush();

      expect(component.emailCopiedMessage).toBe(DEFAULT_EMAIL_COPIED_MESSAGE);
      expect(writeText).toHaveBeenCalledWith('partners@example.org');
      expect(clipboard.copy).not.toHaveBeenCalled();
      expect(snackBar.open).toHaveBeenCalledTimes(1);
      expect(snackBar.open).toHaveBeenCalledWith(DEFAULT_EMAIL_COPIED_MESSAGE, '', { duration: 2000, panelClass: 'success' });
    });

    it('shows the configured message', async () => {
      setAsyncClipboard({ writeText: jest.fn(() => Promise.resolve()) });
      create({ partnerWithUs: { ...CONFIG.partnerWithUs, emailCopiedMessage: 'Address copied!' } });

      click();
      await flush();

      expect(snackBar.open).toHaveBeenCalledWith('Address copied!', '', expect.anything());
    });

    it.each([
      ['blank', '   '],
      ['not a string', 5],
    ])('shows the default message when the configured one is %s', (_case, emailCopiedMessage) => {
      const component = create({ partnerWithUs: { ...CONFIG.partnerWithUs, emailCopiedMessage, copyEmailLabel: emailCopiedMessage } });

      expect(component.emailCopiedMessage).toBe(DEFAULT_EMAIL_COPIED_MESSAGE);
      expect(component.copyEmailLabel).toBe(DEFAULT_COPY_EMAIL_LABEL);
    });

    it('falls back to the cdk clipboard when there is no async clipboard', () => {
      create(CONFIG);

      click();

      expect(clipboard.copy).toHaveBeenCalledWith('partners@example.org');
      expect(snackBar.open).toHaveBeenCalledTimes(1);
    });

    it('falls back to the cdk clipboard when the async clipboard refuses', async () => {
      setAsyncClipboard({ writeText: jest.fn(() => Promise.reject(new Error('denied'))) });
      create(CONFIG);

      click();
      await flush();

      expect(clipboard.copy).toHaveBeenCalledWith('partners@example.org');
      expect(snackBar.open).toHaveBeenCalledTimes(1);
    });

    it('shows no message when the address could not be copied', () => {
      clipboard.copy.mockReturnValue(false);
      create(CONFIG);

      click();

      expect(clipboard.copy).toHaveBeenCalled();
      expect(snackBar.open).not.toHaveBeenCalled();
    });

    it('does nothing without an address', () => {
      const component = create(CONFIG);

      component.copyEmail('');

      expect(clipboard.copy).not.toHaveBeenCalled();
      expect(snackBar.open).not.toHaveBeenCalled();
    });
  });

  describe('icon', () => {
    it('shows the configured email icon in the card', () => {
      const component = create({ partnerWithUs: { description: ['Write to:', 'Sample Person'], emailIcon: EMAIL_ICON } });

      expect(component.emailIcon).toBe(EMAIL_ICON);
      expect(query('.partner-with-us__card .partner-with-us__icon img')?.getAttribute('src')).toBe(EMAIL_ICON);
      expect(query('.partner-with-us__icon-default')).toBeNull();
    });

    it.each([
      ['missing', {}],
      ['empty', { emailIcon: '' }],
    ])('shows the built-in envelope when the email icon is %s', (_case, icon) => {
      const component = create({ partnerWithUs: { description: ['Write to:', 'Sample Person'], ...icon } });

      expect(component.emailIcon).toBe('');
      expect(query('.partner-with-us__icon img')).toBeNull();
      expect(query('.partner-with-us__icon .partner-with-us__icon-default')).not.toBeNull();
    });
  });

  describe('background', () => {
    it('uses the configured background clip as the hero pattern', () => {
      const component = create({ partnerWithUs: { tittle: 'Partner', backgroundClip: BACKGROUND_CLIP } });

      expect(component.backgroundImage).toBe(`url("${BACKGROUND_CLIP}")`);
      expect(query('.partner-with-us__hero .partner-with-us__background')?.style.backgroundImage).toContain(BACKGROUND_CLIP);
    });

    it.each([
      ['missing', { tittle: 'Partner' }],
      ['empty', { tittle: 'Partner', backgroundClip: '' }],
    ])('sets no pattern when the background clip is %s', (_case, partnerWithUs) => {
      const component = create({ partnerWithUs });

      expect(component.backgroundImage).toBe('');
      expect(query('.partner-with-us__background')?.style.backgroundImage).toBe('');
    });
  });
});
