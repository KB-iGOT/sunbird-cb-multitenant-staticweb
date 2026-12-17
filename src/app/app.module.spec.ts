import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AppModule, ENVIRONMENT, appInitializer } from './app.module';
import { AppRoutingModule } from './app-routing.module';
import { ThemeHostComponent } from './theme-host/theme-host.component';
import { PartnerWithUsComponent } from './components/partner-with-us/partner-with-us.component';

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
  it('renders the partner-with-us page on its own and under a tenant id, then the theme host for the root and a single tenant id segment', () => {
    TestBed.configureTestingModule({ imports: [AppRoutingModule] });

    expect(TestBed.inject(Router).config).toEqual([
      { path: 'partner-with-us', component: PartnerWithUsComponent },
      { path: ':id/partner-with-us', component: PartnerWithUsComponent },
      { path: ':id', component: ThemeHostComponent },
      { path: '', component: ThemeHostComponent },
    ]);
  });
});
