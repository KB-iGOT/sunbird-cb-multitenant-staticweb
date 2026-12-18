import { of, Subject, throwError } from 'rxjs';
import { HeroBannerComponent } from './hero-banner.component';
import { SectionBadgeComponent } from '../section-badge/section-badge.component';
import { formatStatistic, HeroStatisticsService } from './hero-statistics.service';

jest.mock('@sunbird-cb/consumption', () => ({ SlidersLibModule: jest.fn() }));

describe('HeroBannerComponent', () => {
  let component: HeroBannerComponent;
  let statisticsService: { fetch: jest.Mock };

  beforeEach(() => {
    statisticsService = { fetch: jest.fn(() => of(null)) };
  });

  const create = (section: any): HeroBannerComponent => {
    component = new HeroBannerComponent(statisticsService as unknown as HeroStatisticsService);
    component.section = section;
    component.ngOnChanges();
    return component;
  };

  const section = (data: any = {}, styleData: any = {}): any => ({
    sectionId: 'hero',
    sectionType: 'heroBanner',
    styleData,
    data,
  });

  it('keeps the active slides and fills missing banner sizes from the largest one', () => {
    create(section({
      sliderData: {
        styleData: { height: 400 },
        sliders: [
          { title: 'One', banners: { l: '/l.png', xs: '/xs.png' } },
          { title: 'Hidden', active: false, banners: { xl: '/xl.png' } },
          { title: 'Two', banners: {} },
          { title: 'Three' },
        ],
      },
    }));

    expect(component.sliders.map(slide => slide.title)).toEqual(['One', 'Two', 'Three']);
    expect(component.sliders[0].banners).toEqual({
      xs: '/xs.png',
      s: '/l.png',
      m: '/l.png',
      l: '/l.png',
      xl: '/l.png',
      xxl: '/l.png',
    });
    expect(component.sliders[1].banners).toEqual({});
    expect(component.sliders[2].banners).toEqual({});
    expect(component.sliderStyle).toEqual({ height: 400 });
  });

  it.each([
    ['xl', { xl: '/xl.png' }],
    ['m', { m: '/m.png' }],
    ['s', { s: '/s.png' }],
    ['xxl', { xxl: '/xxl.png' }],
  ])('falls back to the %s banner', (size, banners) => {
    create(section({ sliderData: { sliders: [{ banners }] } }));

    expect(component.sliders[0].banners.xs).toBe(`/${size}.png`);
    expect(component.sliders[0].banners.xxl).toBe(`/${size}.png`);
  });

  it('treats empty banner urls as missing, both for the fallback and the sizes it fills', () => {
    create(section({ sliderData: { sliders: [{ banners: { xl: '', l: '/l.png', m: '' } }] } }));

    expect(component.sliders[0].banners).toEqual({
      xs: '/l.png', s: '/l.png', m: '/l.png', l: '/l.png', xl: '/l.png', xxl: '/l.png',
    });
  });

  it('shows no slides when the slider is inactive', () => {
    create(section({ sliderData: { active: false, sliders: [{ banners: { xl: '/xl.png' } }] } }));

    expect(component.sliders).toEqual([]);
  });

  it('handles a slider without slides or style', () => {
    create(section({ sliderData: {} }));

    expect(component.sliders).toEqual([]);
    expect(component.sliderStyle).toEqual({});
  });

  it('keeps the active statistics', () => {
    create(section({ statistics: [{ value: '10', label: 'A' }, { value: '20', label: 'B', active: false }] }));

    expect(component.statistics).toEqual([{ value: '10', label: 'A' }]);
  });

  describe('live statistics', () => {
    const url = 'https://igotkarmayogi.gov.in/assets/jsonfiles/configurations.json';
    const response = {
      karmayogiOnboarded: '20163142',
      courseProgramCompletionCount: '197798443',
      learningHours: '7151',
      registeredMdo: '27161',
      landingPageUpdateTime: '2026-12-18 12:00:35',
    };
    const statistics = [
      { value: '20 Million+', label: 'Registered Users', apiKey: 'karmayogiOnboarded', applyUnits: true },
      { value: '191 Million+', label: 'Course Completions', apiKey: 'courseProgramCompletionCount', applyUnits: true },
      { value: '231 Million+', label: 'Learning Hours', apiKey: 'learningHours', applyUnits: true },
      { value: '27 Thousand+', label: 'Departments & Organisations', apiKey: 'registeredMdo', applyUnits: true },
    ];
    const statisticsFormat = {
      suffix: '+',
      units: [
        { value: 1000000000, label: 'Billion' },
        { value: 1000000, label: 'Million' },
        { value: 1000, label: 'Thousand' },
      ],
    };

    it('does not call the API when statisticsApiCall is off and shows the configured values', () => {
      create(section({ statistics, statisticsApiUrl: url }));
      create(section({ statistics, statisticsApiUrl: url, statisticsApiCall: false }));

      expect(statisticsService.fetch).not.toHaveBeenCalled();
      expect(component.statistics.map(stat => stat.value))
        .toEqual(['20 Million+', '191 Million+', '231 Million+', '27 Thousand+']);
    });

    it('takes each value from the response field its apiKey names, shown in the configured units', () => {
      statisticsService.fetch.mockReturnValue(of(response));
      create(section({ statistics, statisticsFormat, statisticsApiCall: true, statisticsApiUrl: url }));

      expect(statisticsService.fetch).toHaveBeenCalledWith(url);
      expect(component.statistics.map(stat => [stat.label, stat.value])).toEqual([
        ['Registered Users', '20 Million+'],
        ['Course Completions', '197 Million+'],
        ['Learning Hours', '7 Thousand+'],
        ['Departments & Organisations', '27 Thousand+'],
      ]);
    });

    it('applies units only to the statistics with applyUnits true', () => {
      statisticsService.fetch.mockReturnValue(of(response));
      create(section({
        statisticsFormat,
        statisticsApiCall: true,
        statisticsApiUrl: url,
        statistics: [
          { value: 'a', label: 'Units', apiKey: 'karmayogiOnboarded', applyUnits: true },
          { value: 'b', label: 'Off', apiKey: 'karmayogiOnboarded', applyUnits: false },
          { value: 'c', label: 'Missing', apiKey: 'karmayogiOnboarded' },
          { value: 'd', label: 'Own units', apiKey: 'karmayogiOnboarded', applyUnits: true,
            format: { units: [{ value: 1000000, label: 'M' }], suffix: '+' } },
          { value: 'e', label: 'Own units, off', apiKey: 'karmayogiOnboarded', applyUnits: false,
            format: { units: [{ value: 1000000, label: 'M' }], suffix: '+' } },
        ],
      }));

      expect(component.statistics.map(stat => stat.value))
        .toEqual(['20 Million+', '20163142', '20163142', '20 M+', '20163142']);
    });

    it('shows the plain count for applyUnits true when no units are configured', () => {
      statisticsService.fetch.mockReturnValue(of(response));
      create(section({ statistics, statisticsApiCall: true, statisticsApiUrl: url }));

      expect(component.statistics.map(stat => stat.value)).toEqual(['20163142', '197798443', '7151', '27161']);
    });

    it('calls the configured url as is', () => {
      create(section({ statistics, statisticsApiCall: true, statisticsApiUrl: 'https://example.org/stats.json' }));

      expect(statisticsService.fetch).toHaveBeenCalledWith('https://example.org/stats.json');
    });

    it.each([undefined, ''])('makes no call without a url (%p) and shows the configured values', statisticsApiUrl => {
      create(section({ statistics, statisticsApiCall: true, statisticsApiUrl }));

      expect(statisticsService.fetch).not.toHaveBeenCalled();
      expect(component.statistics).toEqual(statistics);
    });

    it('keeps the configured value for a stat without apiKey, a missing field or a non number', () => {
      statisticsService.fetch.mockReturnValue(of({ registeredMdo: 'n/a', karmayogiOnboarded: '5000' }));
      create(section({
        statisticsFormat,
        statisticsApiCall: true,
        statisticsApiUrl: url,
        statistics: [
          { value: 'static', label: 'No key' },
          { value: 'missing', label: 'Missing', apiKey: 'notInResponse' },
          { value: 'nan', label: 'Not a number', apiKey: 'registeredMdo' },
          { value: 'old', label: 'Live', apiKey: 'karmayogiOnboarded', applyUnits: true },
        ],
      }));

      expect(component.statistics.map(stat => stat.value)).toEqual(['static', 'missing', 'nan', '5 Thousand+']);
    });

    it('keeps the configured values when the call fails', () => {
      statisticsService.fetch.mockReturnValue(of(null));
      create(section({ statistics, statisticsApiCall: true, statisticsApiUrl: url }));

      expect(component.statistics).toEqual(statistics);
    });

    it('skips the call when no statistic has an apiKey', () => {
      create(section({ statistics: [{ value: '1', label: 'A', apiKey: '' }], statisticsApiCall: true, statisticsApiUrl: url }));

      expect(statisticsService.fetch).not.toHaveBeenCalled();
    });

    it('drops the pending call when the section changes or the component is destroyed', () => {
      const pending = new Subject<any>();
      statisticsService.fetch.mockReturnValue(pending);
      create(section({ statistics, statisticsApiCall: true, statisticsApiUrl: url }));
      component.section = section({ statistics: [{ value: 'new', label: 'New', apiKey: 'registeredMdo' }] });
      component.ngOnChanges();
      pending.next(response);

      expect(component.statistics).toEqual([{ value: 'new', label: 'New', apiKey: 'registeredMdo' }]);

      create(section({ statistics, statisticsApiCall: true, statisticsApiUrl: url }));
      component.ngOnDestroy();
      pending.next(response);

      expect(component.statistics).toEqual(statistics);
    });
  });

  it('renders nothing without a section', () => {
    create(null);

    expect(component.sliders).toEqual([]);
    expect(component.sliderStyle).toEqual({});
    expect(component.statistics).toEqual([]);
    expect(component.style).toEqual({});
  });

  it('exposes the section style', () => {
    expect(create(section({}, { textColor: '#fff' })).style).toEqual({ textColor: '#fff' });
  });
});

describe('formatStatistic', () => {
  const format = {
    suffix: '+',
    // order in the form does not matter
    units: [
      { value: 1000, label: 'Thousand' },
      { value: 1000000000, label: 'Billion' },
      { value: 1000000, label: 'Million' },
    ],
  };

  it.each([
    ['20163142', '20 Million+'],
    ['197798443', '197 Million+'],
    ['27161', '27 Thousand+'],
    ['1000', '1 Thousand+'],
    [2500000000, '2 Billion+'],
    ['999', '999'],
    [0, '0'],
  ])('formats %p as %p with units', (raw, expected) => {
    expect(formatStatistic(raw, format)).toBe(expected);
  });

  it.each([undefined, null, {}, { suffix: '+' }, { units: [] }])('shows the plain count with format %p', f => {
    expect(formatStatistic('20163142', f as any)).toBe('20163142');
  });

  it('uses the unit and suffix text as configured', () => {
    expect(formatStatistic('20163142', { units: [{ value: 100000, label: 'Lakh' }] })).toBe('201 Lakh');
    expect(formatStatistic('20163142', { units: [{ value: 1000000, label: '' }], suffix: 'M+' })).toBe('20M+');
  });

  it('ignores units without a usable value', () => {
    expect(formatStatistic('5000', { units: [{ value: 0, label: 'Zero' }, { value: 'x' as any, label: 'X' }, null as any] }))
      .toBe('5000');
  });

  it.each([undefined, null, '', 'n/a', {}, true])('gives undefined for %p', raw => {
    expect(formatStatistic(raw, format)).toBeUndefined();
  });
});

describe('HeroStatisticsService', () => {
  const fetchWith = (result: any, url = 'https://example.org/stats.json') => {
    const http = { get: jest.fn(() => result) };
    let response: any = 'not emitted';
    new HeroStatisticsService(http as any).fetch(url).subscribe(value => (response = value));
    return { http, response };
  };

  it('gets the url as is and gives the response object', () => {
    const { http, response } = fetchWith(of({ registeredMdo: '1' }));

    expect(http.get).toHaveBeenCalledWith('https://example.org/stats.json');
    expect(response).toEqual({ registeredMdo: '1' });
  });

  it.each([
    ['a failed call', throwError(() => new Error('offline'))],
    ['a response that is not an object', of('oops')],
  ])('gives null for %s', (_label: string, result: any) => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    expect(fetchWith(result).response).toBeNull();
  });
});

describe('SectionBadgeComponent', () => {
  it('has no badge by default and keeps the badge it is given', () => {
    const badge = new SectionBadgeComponent();
    expect(badge.badge).toBeNull();

    badge.badge = { active: true, text: 'NEW' };
    expect(badge.badge).toEqual({ active: true, text: 'NEW' });
  });
});
