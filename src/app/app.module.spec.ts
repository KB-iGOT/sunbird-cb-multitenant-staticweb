import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AppModule, ENVIRONMENT, appInitializer } from './app.module';
import { AppRoutingModule, routes } from './app-routing.module';
import { ThemeHostComponent } from './theme-host/theme-host.component';

describe('AppModule', () => {
  it('is defined with its environment token', () => {
    expect(AppModule).toBeDefined();
    expect(ENVIRONMENT.toString()).toContain('environment');
  });

  describe('appInitializer', () => {
    let initSvc: { init: jest.Mock };
    let telemetrySvc: { initialize: jest.Mock };

    beforeEach(() => {
      initSvc = { init: jest.fn().mockResolvedValue(undefined) };
      telemetrySvc = { initialize: jest.fn() };
    });

    it('loads the configuration, then starts telemetry', async () => {
      const order: string[] = [];
      initSvc.init.mockImplementation(async () => { order.push('init'); });
      telemetrySvc.initialize.mockImplementation(() => order.push('telemetry'));

      await appInitializer(initSvc as any, telemetrySvc as any)();

      expect(order).toEqual(['init', 'telemetry']);
    });

    it('logs a failed configuration load and still starts telemetry', async () => {
      const error = new Error('could not fetch configurations');
      initSvc.init.mockRejectedValue(error);
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

      await expect(appInitializer(initSvc as any, telemetrySvc as any)()).resolves.toBeUndefined();

      expect(consoleError).toHaveBeenCalledWith('ERROR DURING APP INITIALIZATION >', error);
      expect(telemetrySvc.initialize).toHaveBeenCalled();
      consoleError.mockRestore();
    });
  });
});

describe('AppRoutingModule', () => {
  it('renders the theme host for the sub-pages, the root and a single tenant id segment', () => {
    TestBed.configureTestingModule({ imports: [AppRoutingModule] });

    expect(TestBed.inject(Router).config).toEqual([
      { path: 'helpcenter', component: ThemeHostComponent, data: { page: 'helpcenter' } },
      { path: ':id/helpcenter', component: ThemeHostComponent, data: { page: 'helpcenter' } },
      { path: 'partner-with-us', component: ThemeHostComponent, data: { page: 'partner-with-us' } },
      { path: ':id/partner-with-us', component: ThemeHostComponent, data: { page: 'partner-with-us' } },
      { path: ':id', component: ThemeHostComponent },
      { path: '', component: ThemeHostComponent },
    ]);
  });

  it('lists the sub-pages before the greedy :id route so they are not taken as tenant ids', () => {
    const paths = routes.map(route => route.path);
    expect(paths.indexOf('helpcenter')).toBeLessThan(paths.indexOf(':id'));
    expect(paths.indexOf('partner-with-us')).toBeLessThan(paths.indexOf(':id'));
  });
});
