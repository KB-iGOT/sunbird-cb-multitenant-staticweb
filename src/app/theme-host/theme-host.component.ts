import { Component, OnInit } from '@angular/core'
import { InitService } from '../services/init.service'
import { TenantConfig } from '../models/tenant.interface'

/**
 * Root component of the landing page routes. Reads the tenant configuration
 * loaded by InitService (APP_INITIALIZER) and renders the theme named by
 * `themeName`, or by `theme.themeName` when the configuration has no root level name.
 * A missing or unknown name renders the default theme.
 */
@Component({
  selector: 'app-theme-host',
  templateUrl: './theme-host.component.html',
})
export class ThemeHostComponent implements OnInit {
  /** Tenant configuration loaded by `InitService.init()`. */
  themeConfig: TenantConfig | null = null

  /** Theme name as received from the api. */
  themeName = ''

  constructor(private readonly initService: InitService) {}

  ngOnInit(): void {
    this.themeConfig = this.initService.configDetails ?? null
    // First non-empty name wins: an empty root name still falls back to theme.themeName.
    const themeNames = [this.themeConfig?.themeName, this.themeConfig?.theme?.themeName]
    this.themeName = themeNames.find(name => !!name) ?? ''
  }
}
