import { ComponentFixture, TestBed, discardPeriodicTasks, fakeAsync, tick } from '@angular/core/testing';
import { InitService } from '../../services/init.service';
import { LogoStripComponent } from './logo-strip.component';

describe('LogoStripComponent', () => {
  let fixture: ComponentFixture<LogoStripComponent>;

  const section = (styleData: any = {}): any => ({
    sectionId: 'partners',
    sectionType: 'logoStrip',
    title: 'Content Partners',
    styleData: { logoHeight: 48, ...styleData },
    data: {
      logos: [
        { active: true, name: 'A', image: 'a.png', url: 'https://a.org', type: 'newTab' },
        { active: true, name: 'B', image: 'b.png', url: '' },
        { active: false, name: 'C', image: 'c.png' },
      ],
    },
  });

  const render = (config: any): HTMLElement => {
    TestBed.configureTestingModule({
      imports: [LogoStripComponent],
      providers: [{ provide: InitService, useValue: { appConfig: { portalURL: '' } } }],
    });
    fixture = TestBed.createComponent(LogoStripComponent);
    fixture.componentRef.setInput('section', config);
    fixture.detectChanges();
    return fixture.nativeElement;
  };

  it('renders the active logos in a row, linked when they have a url', () => {
    const element = render(section());

    expect(element.querySelectorAll('.logo-row .image-wrapper').length).toBe(2);
    expect(element.querySelector('a.image-wrapper')!.getAttribute('href')).toBe('https://a.org');
    expect(element.querySelector('a.image-wrapper')!.getAttribute('target')).toBe('_blank');
    expect(element.querySelector('.partner-carousel-container')).toBeNull();
  });

  it('loops the logos as a carousel when scrolling is on', fakeAsync(() => {
    const element = render(section({ scrolling: true }));
    fixture.detectChanges();

    expect(element.querySelector('.logo-row')).toBeNull();
    expect(element.querySelectorAll('.provider .image-wrapper').length).toBe(4);

    tick(5000);
    expect((element.querySelector('.provider') as HTMLElement).style.transform).toBe('translateX(-140px)');
    fixture.destroy();
    discardPeriodicTasks();
  }));

  it('greys the logos out when configured', () => {
    expect(render(section({ grayscale: true })).querySelector('.logo-section')!.classList).toContain('grayscale');
  });
});
