import { Component, OnInit } from '@angular/core'
import { InitService } from '../services/init.service'
import { TenantConfig } from '../models/tenant.interface'

/**
 * Root component of the landing page routes. Reads the tenant configuration
 * loaded by InitService (APP_INITIALIZER) and renders the theme named by
 * `themeName`. A missing or unknown name renders the default theme.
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

  constructor(private initService: InitService) {}

  ngOnInit(): void {
    this.themeConfig = this.initService.configDetails || null
    this.themeName = (this.themeConfig && this.themeConfig.themeName) || ''
  }
}
