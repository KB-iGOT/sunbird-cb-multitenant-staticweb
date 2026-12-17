import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ThemeHostComponent } from './theme-host/theme-host.component';
import { PAGE_ROUTES } from './models/help-center.interface';

/**
 * Sub-pages listed in PAGE_ROUTES (Help Center) render inside the same theme as the
 * landing page: header and footer stay, only the main content changes.
 * Reachable both as '/helpcenter' and as '/<tenant id>/helpcenter'.
 */
const pageRoutes: Routes = [];
for (const page of PAGE_ROUTES) {
  pageRoutes.push(
    { path: page, component: ThemeHostComponent, data: { page } },
    { path: `:id/${page}`, component: ThemeHostComponent, data: { page } },
  );
}

// ':id' is a greedy single-segment match — any future literal route
// (e.g. 'login') must be listed above it or it will be captured as an id instead.
// Each page of APP_PAGE_PATHS (constant/app-pages.ts) gets two routes: on its own,
// for a tenant picked by the subdomain, and under a tenant id ('/iiidem/partner-with-us').
export const routes: Routes = [
  ...pageRoutes,
  { path: ':id', component: ThemeHostComponent },
  { path: '', component: ThemeHostComponent },
];

@NgModule({
  // 'page' links move between pages in-app: start each page at the top, not at the clicked link's scroll position
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'enabled' })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
