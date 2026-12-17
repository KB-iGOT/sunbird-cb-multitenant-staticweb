import { APP_INITIALIZER, NgModule, InjectionToken } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { ThemeHostComponent } from './theme-host/theme-host.component';
import { PartnerWithUsComponent } from './components/partner-with-us/partner-with-us.component';
import { DefaultThemeComponent } from './themes/default-theme/default-theme.component';
import { DpiThemeComponent } from './themes/dpi-theme/dpi-theme.component';
import { TranslateModule, TranslateLoader } from '@ngx-translate/core'
import {
  AnnouncementsModule,
  CommonStripModule,
  CommonMethodsService,
  ContentStripWithTabsLibModule,
  DataPointsModule,
  HttpLoaderFactory,
  SlidersLibModule,
  WIDGET_REGISTRATION_LIB_CONFIG,
} from '@sunbird-cb/consumption'
import { LoggerService, NPSGridService } from '@sunbird-cb/utils-v2'
import { InitService } from './services/init.service';
import { environment } from '../environments/environment';
import { SbUiResolverModule, SbUiResolverService } from '@sunbird-cb/resolver-v2';
import { PipePublicURL } from './pipes/pipe-public-URL/pipe-public-URL.pipe';
import { ChatbotComponent } from './chatbot/chatbot.component';
import { AppTelemetryService } from './services/telemetry.service';

export const ENVIRONMENT = new InjectionToken<any>('environment');

/** Loads the tenant configuration, then starts telemetry (also when loading failed). Exported for tests. */
export const appInitializer = (initSvc: InitService, telemetrySvc: AppTelemetryService) => async () => {
  try {
    await initSvc.init()
  } catch (error) {
    console.error('ERROR DURING APP INITIALIZATION >', error)
  }
  // Telemetry needs the tenant configuration loaded by init().
  telemetrySvc.initialize()
}

@NgModule({
  declarations: [
    AppComponent,
    ThemeHostComponent,
    DefaultThemeComponent,
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    HttpClientModule,
    MatIconModule,
    AppRoutingModule,
    AnnouncementsModule,
    CommonStripModule,
    ContentStripWithTabsLibModule,
    DataPointsModule,
    SlidersLibModule,
    TranslateModule,
    PipePublicURL,
    ChatbotComponent,
    DpiThemeComponent,
    PartnerWithUsComponent,
    SbUiResolverModule.forRoot([...WIDGET_REGISTRATION_LIB_CONFIG]),
    TranslateModule.forRoot({
      loader: {
        provide: TranslateLoader,
        useFactory: HttpLoaderFactory,
        deps: [HttpClient],
      },
    }),
  ],
  providers: [
    CommonMethodsService,
    LoggerService,
    // Required by the utils-v2 TelemetryService and not provided in root by the library.
    NPSGridService,
    SbUiResolverService,
    {
      provide: ENVIRONMENT,
      useValue: environment
    },
    {
      provide: 'environment',
      useValue: environment
    },
    {
      deps: [InitService, AppTelemetryService],
      multi: true,
      provide: APP_INITIALIZER,
      useFactory: appInitializer,
    },
    {
      provide: TranslateLoader,
      useFactory: HttpLoaderFactory,
      deps: [HttpClient],
    },
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
