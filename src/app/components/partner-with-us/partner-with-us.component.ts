import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InitService } from '../../services/init.service';
import { TenantPartnerWithUs } from '../../models/tenant.interface';

/** Doodle pattern behind the page, the same one the contact-us page uses. */
export const DEFAULT_PARTNER_BACKGROUND = 'assets/images/partner-with-us/background-clip.svg';

/**
 * Partner-with-us page, laid out like the contact-us page: the `partnerWithUs`
 * title as the page heading, then a white card with an email icon and one
 * paragraph per description entry, on a tinted, patterned background.
 * Reads the configuration loaded by InitService (APP_INITIALIZER).
 */
@Component({
  selector: 'app-partner-with-us',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './partner-with-us.component.html',
  styleUrls: ['./partner-with-us.component.scss'],
})
export class PartnerWithUsComponent implements OnInit {
  title = '';
  descriptions: string[] = [];
  backgroundImage = '';

  constructor(private readonly initService: InitService) {}

  ngOnInit(): void {
    const config: TenantPartnerWithUs =
      (this.initService.configDetails && this.initService.configDetails.partnerWithUs) || {};

    this.title = config.tittle || config.title || '';
    this.descriptions = Array.isArray(config.description)
      ? config.description.filter(line => typeof line === 'string' && line.trim() !== '')
      : [];
    this.backgroundImage = `url("${config.backgroundImage || DEFAULT_PARTNER_BACKGROUND}")`;
  }
}
