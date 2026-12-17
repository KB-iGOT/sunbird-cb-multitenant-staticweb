import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ThemeHostComponent } from './theme-host/theme-host.component';
import { PartnerWithUsComponent } from './components/partner-with-us/partner-with-us.component';

// ':id' is a greedy single-segment match — any future literal route
// (e.g. 'login') must be listed above it or it will be captured as an id instead.
// Each page of APP_PAGE_PATHS (constant/app-pages.ts) gets two routes: on its own,
// for a tenant picked by the subdomain, and under a tenant id ('/iiidem/partner-with-us').
const routes: Routes = [
  { path: 'partner-with-us', component: PartnerWithUsComponent },
  { path: ':id/partner-with-us', component: PartnerWithUsComponent },
  { path: ':id', component: ThemeHostComponent },
  { path: '', component: ThemeHostComponent },
];

@NgModule({
  // 'page' links move between pages in-app: start each page at the top, not at the clicked link's scroll position
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'enabled' })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
