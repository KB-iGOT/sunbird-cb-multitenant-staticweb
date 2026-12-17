import {
  PageLinkDirective, isActive, nonEmpty, resolveAppPageUrl, resolvePortalUrl, scrollToSection, trimTrailingSlashes,
  writeToClipboard,
} from './page-link.directive';

const flushPromises = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) {
    await Promise.resolve();
  }
};

const clickEvent = (): any => ({ preventDefault: jest.fn() });

const setClipboard = (value: any): void => {
  Object.defineProperty(navigator, 'clipboard', { value, configurable: true });
};

const addSection = (id: string): any => {
  const section: any = document.createElement('section');
  section.id = id;
  section.scrollIntoView = jest.fn();
  document.body.append(section);
  return section;
};

describe('page-link helpers', () => {
  describe('nonEmpty', () => {
    it('keeps a value that is set', () => {
      expect(nonEmpty('a')).toBe('a');
      expect(nonEmpty(' ')).toBe(' ');
    });

    it.each([[''], [null], [undefined]])('turns %p into undefined so `??` falls back', value => {
      expect(nonEmpty(value)).toBeUndefined();
      expect(nonEmpty(value) ?? 'fallback').toBe('fallback');
    });
  });

  describe('trimTrailingSlashes', () => {
    it.each([
      ['https://portal.org/', 'https://portal.org'],
      ['https://portal.org///', 'https://portal.org'],
      ['https://portal.org', 'https://portal.org'],
      ['/', ''],
      ['', ''],
    ])('trims %p to %p', (url, expected) => {
      expect(trimTrailingSlashes(url)).toBe(expected);
    });

    it('handles a long run of slashes quickly', () => {
      expect(trimTrailingSlashes(`a${'/'.repeat(100000)}`)).toBe('a');
    });
  });

  afterEach(() => {
    setClipboard(undefined);
    delete (document as any).execCommand;
  });

  describe('isActive', () => {
    it('is false for missing items and items switched off', () => {
      expect(isActive(null)).toBe(false);
      expect(isActive(undefined)).toBe(false);
      expect(isActive({ active: false })).toBe(false);
    });

    it('is true unless active is false', () => {
      expect(isActive({})).toBe(true);
      expect(isActive({ active: true })).toBe(true);
    });
  });

  describe('scrollToSection', () => {
    it('scrolls to the section with or without a leading #', () => {
      const section = addSection('about');

      scrollToSection('#about');
      scrollToSection('about');

      expect(section.scrollIntoView).toHaveBeenCalledTimes(2);
      expect(section.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
      section.remove();
    });

    it('does nothing for an empty or unknown id', () => {
      const getElementById = jest.spyOn(document, 'getElementById');

      expect(() => scrollToSection(null)).not.toThrow();
      expect(() => scrollToSection(undefined)).not.toThrow();
      expect(getElementById).not.toHaveBeenCalled();
      expect(() => scrollToSection('missing')).not.toThrow();
      expect(getElementById).toHaveBeenCalledWith('missing');
      getElementById.mockRestore();
    });
  });

  describe('writeToClipboard', () => {
    it('uses the async clipboard api when available', async () => {
      const writeText = jest.fn().mockResolvedValue(undefined);
      setClipboard({ writeText });

      await writeToClipboard('hello');

      expect(writeText).toHaveBeenCalledWith('hello');
    });

    it('falls back to execCommand and removes the textarea', async () => {
      const execCommand = jest.fn().mockReturnValue(true);
      (document as any).execCommand = execCommand;

      await expect(writeToClipboard('hello')).resolves.toBeUndefined();

      expect(execCommand).toHaveBeenCalledWith('copy');
      expect(document.querySelector('textarea')).toBeNull();
    });

    it('falls back when the clipboard has no writeText', async () => {
      setClipboard({});
      (document as any).execCommand = jest.fn().mockReturnValue(true);

      await expect(writeToClipboard('hello')).resolves.toBeUndefined();
    });

    it('rejects when the browser refuses to copy', async () => {
      (document as any).execCommand = jest.fn().mockReturnValue(false);

      await expect(writeToClipboard('hello')).rejects.toThrow('The browser refused to copy the text');
      expect(document.querySelector('textarea')).toBeNull();
    });
  });

  describe('resolvePortalUrl', () => {
    it('leaves empty and absolute urls alone', () => {
      expect(resolvePortalUrl('', 'https://portal.org')).toBe('');
      expect(resolvePortalUrl('https://a.org/x', 'https://portal.org')).toBe('https://a.org/x');
      expect(resolvePortalUrl('mailto:a@b.org', 'https://portal.org')).toBe('mailto:a@b.org');
      expect(resolvePortalUrl('//cdn.org/a.png', 'https://portal.org')).toBe('//cdn.org/a.png');
    });

    it('keeps relative urls when there is no portal url', () => {
      expect(resolvePortalUrl('/public/faq', '')).toBe('/public/faq');
    });

    it('joins relative urls to the portal url with a single slash', () => {
      expect(resolvePortalUrl('/protected/v8', 'https://portal.org/')).toBe('https://portal.org/protected/v8');
      expect(resolvePortalUrl('protected/v8', 'https://portal.org')).toBe('https://portal.org/protected/v8');
    });
  });
});

describe('resolveAppPageUrl', () => {
  it.each([
    ['partner-with-us', '/iiidem', '/iiidem/partner-with-us'],
    ['/partner-with-us', '/iiidem/', '/iiidem/partner-with-us'],
    ['partner-with-us', '/iiidem/partner-with-us', '/iiidem/partner-with-us'],
    ['partner-with-us?x=1#top', '/iiidem', '/iiidem/partner-with-us?x=1#top'],
  ])('puts %s under the tenant id of %s', (url, pathname, expected) => {
    expect(resolveAppPageUrl(url, pathname)).toBe(expected);
  });

  it.each(['/', '/partner-with-us'])('keeps the page at the root without a tenant id in %s', pathname => {
    expect(resolveAppPageUrl('/partner-with-us', pathname)).toBe('/partner-with-us');
  });

  it('returns absolute and empty urls as is', () => {
    expect(resolveAppPageUrl('https://example.org/page', '/iiidem')).toBe('https://example.org/page');
    expect(resolveAppPageUrl('', '/iiidem')).toBe('');
  });
});

describe('PageLinkDirective', () => {
  let directive: PageLinkDirective;
  let initService: any;
  let router: any;

  const create = (link: any): PageLinkDirective => {
    directive = new PageLinkDirective(initService, router);
    directive.link = link;
    directive.ngOnChanges();
    return directive;
  }

  beforeEach(() => {
    jest.useFakeTimers();
    initService = { appConfig: { portalURL: 'https://portal.example.org/' } };
    router = { navigateByUrl: jest.fn().mockResolvedValue(true) };
  });

  afterEach(() => {
    directive.ngOnDestroy();
    jest.useRealTimers();
    setClipboard(undefined);
    delete (document as any).execCommand;
  });

  it('defaults to a navigate link without a link', () => {
    create(null);

    expect(directive.type).toBe('navigate');
    expect(directive.copiedLabel).toBe('Copied!');
    expect(directive.href).toBeNull();
    expect(directive.target).toBeNull();
    expect(directive.rel).toBeNull();
    expect(directive.role).toBeNull();
  });

  it('uses the configured copied label', () => {
    create({ type: 'copy', copiedLabel: 'Done' });

    expect(directive.copiedLabel).toBe('Done');
  });

  it('treats an empty type and copied label as missing', () => {
    create({ type: '', copiedLabel: '', url: 'https://example.org' });

    expect(directive.type).toBe('navigate');
    expect(directive.copiedLabel).toBe('Copied!');
  });

  it('points a scroll link at its section id, or at the url', () => {
    expect(create({ type: 'scroll', sectionId: '#about' }).href).toBe('#about');
    expect(create({ type: 'scroll', url: 'team' }).href).toBe('#team');
    expect(create({ type: 'scroll' }).href).toBe('#');
    expect(create({ type: 'scroll', sectionId: '', url: 'team' }).href).toBe('#team');
  });

  it('makes a copy link a button', () => {
    create({ type: 'copy', copyText: 'x' });

    expect(directive.href).toBe('#');
    expect(directive.role).toBe('button');
  });

  it('resolves a relative navigate url against the portal url, in the same tab', () => {
    create({ type: 'navigate', url: '/public/faq' });

    expect(directive.href).toBe('https://portal.example.org/public/faq');
    expect(directive.target).toBeNull();
  });

  it.each(['newTab', 'link'])('opens %s links in a new tab', type => {
    create({ type, url: 'https://example.org/contact' });

    expect(directive.href).toBe('https://example.org/contact');
    expect(directive.target).toBe('_blank');
    expect(directive.rel).toBe('noopener noreferrer');
  });

  it('does not open a new tab without a url', () => {
    create({ type: 'newTab', url: '' });

    expect(directive.href).toBeNull();
    expect(directive.target).toBeNull();
    expect(directive.rel).toBeNull();
  });

  it('resets the attributes when the link changes', () => {
    create({ type: 'newTab', url: 'https://example.org' });
    directive.link = { type: 'navigate', url: 'https://example.org' };
    directive.ngOnChanges();

    expect(directive.target).toBeNull();
    expect(directive.rel).toBeNull();
  });

  it('scrolls to the section on click of a scroll link', () => {
    const section = addSection('about');
    const event = clickEvent();

    create({ type: 'scroll', sectionId: 'about' }).onClick(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(section.scrollIntoView).toHaveBeenCalled();
    section.remove();
  });

  it('falls back to the url to scroll to', () => {
    const section = addSection('team');

    create({ type: 'scroll', url: '#team' }).onClick(clickEvent());

    expect(section.scrollIntoView).toHaveBeenCalled();
    section.remove();
  });

  it('keeps a link without a url from reloading the page', () => {
    const event = clickEvent();

    create({ type: 'navigate', url: '' }).onClick(event);

    expect(event.preventDefault).toHaveBeenCalled();
  });

  it('lets the browser follow a link with a url', () => {
    const event = clickEvent();

    create({ type: 'navigate', url: 'https://example.org' }).onClick(event);

    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it('handles a click without a link', () => {
    const event = clickEvent();
    directive = new PageLinkDirective(initService, router);

    directive.onClick(event);

    expect(event.preventDefault).toHaveBeenCalled();
  });

  it('scrolls to the url section when the section id is empty', () => {
    const section = addSection('team');

    create({ type: 'scroll', sectionId: '', url: '#team' }).onClick(clickEvent());

    expect(section.scrollIntoView).toHaveBeenCalled();
    section.remove();
  });

  it.each([
    ['the label when the copy text is empty', { copyText: '', label: 'Phone', url: 'tel:1' }, 'Phone'],
    ['the url when copy text and label are empty', { copyText: '', label: '', url: 'tel:1' }, 'tel:1'],
  ])('copies %s', async (_case, link, expected) => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });

    create({ type: 'copy', ...link }).onClick(clickEvent());
    await flushPromises();

    expect(writeText).toHaveBeenCalledWith(expected);
  });

  it('copies the copy text and confirms it for two seconds', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const event = clickEvent();

    create({ type: 'copy', label: 'Phone', copyText: '+911100' }).onClick(event);
    await flushPromises();

    expect(event.preventDefault).toHaveBeenCalled();
    expect(writeText).toHaveBeenCalledWith('+911100');
    expect(directive.copied).toBe(true);

    jest.advanceTimersByTime(1999);
    expect(directive.copied).toBe(true);
    jest.advanceTimersByTime(1);
    expect(directive.copied).toBe(false);
  });

  it('copies the label, then the url, when there is no copy text', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });

    create({ type: 'copy', label: 'Phone' }).onClick(clickEvent());
    create({ type: 'copy', url: 'https://a.org' }).onClick(clickEvent());
    await flushPromises();

    expect(writeText).toHaveBeenNthCalledWith(1, 'Phone');
    expect(writeText).toHaveBeenNthCalledWith(2, 'https://a.org');
  });

  it('does nothing when there is nothing to copy', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });

    create({ type: 'copy' }).onClick(clickEvent());
    await flushPromises();

    expect(writeText).not.toHaveBeenCalled();
    expect(directive.copied).toBe(false);
  });

  it('does not confirm the copy when the browser refuses it', async () => {
    setClipboard({ writeText: jest.fn().mockRejectedValue(new Error('denied')) });

    create({ type: 'copy', copyText: 'x' }).onClick(clickEvent());
    await flushPromises();

    expect(directive.copied).toBe(false);
  });

  describe('page links', () => {
    const atPath = (pathname: string): void => {
      jest.spyOn(window, 'location', 'get').mockReturnValue({ pathname } as Location);
    };

    afterEach(() => jest.restoreAllMocks());

    it('points at the page under the current tenant id, not the portal url, in the same tab', () => {
      atPath('/iiidem');

      create({ type: 'page', url: '/partner-with-us' });

      expect(directive.href).toBe('/iiidem/partner-with-us');
      expect(directive.target).toBeNull();
      expect(directive.rel).toBeNull();
    });

    it('points at the page at the root when the tenant comes from the subdomain', () => {
      atPath('/');

      expect(create({ type: 'page', url: 'partner-with-us' }).href).toBe('/partner-with-us');
    });

    it('has no href without a url', () => {
      atPath('/iiidem');

      expect(create({ type: 'page' }).href).toBeNull();
    });

    it('routes to the page in-app on click', () => {
      atPath('/iiidem');
      const event = clickEvent();

      create({ type: 'page', url: 'partner-with-us' }).onClick(event);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(router.navigateByUrl).toHaveBeenCalledWith('/iiidem/partner-with-us');
    });

    it.each([
      ['ctrl', { ctrlKey: true }],
      ['cmd', { metaKey: true }],
      ['shift', { shiftKey: true }],
      ['alt', { altKey: true }],
      ['middle button', { button: 1 }],
    ])('lets the browser open the page elsewhere on a %s click', (_case, modifiers) => {
      atPath('/iiidem');
      const event = { ...clickEvent(), ...modifiers };

      create({ type: 'page', url: 'partner-with-us' }).onClick(event);

      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('lets the browser follow an absolute url', () => {
      atPath('/iiidem');
      const event = clickEvent();

      create({ type: 'page', url: 'https://example.org/page' }).onClick(event);

      expect(directive.href).toBe('https://example.org/page');
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('keeps a page link without a url from reloading the page', () => {
      atPath('/iiidem');
      const event = clickEvent();

      create({ type: 'page', url: '' }).onClick(event);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });
  });

  it('clears the pending copied timeout on destroy', () => {
    const clearTimeoutSpy = jest.spyOn(globalThis, 'clearTimeout');
    create({ type: 'copy' });

    directive.ngOnDestroy();

    expect(clearTimeoutSpy).toHaveBeenCalled();
    clearTimeoutSpy.mockRestore();
  });
});
