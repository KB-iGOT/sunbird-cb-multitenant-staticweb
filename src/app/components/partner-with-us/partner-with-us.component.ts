import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InitService } from '../../services/init.service';
import { TenantPartnerWithUs } from '../../models/tenant.interface';

/**
 * Partner-with-us page, laid out like the contact-us page: the `partnerWithUs`
 * title as the page heading, then a white card with an email icon and one
 * paragraph per description entry, on a tinted background. The pattern
 * (`backgroundClip`) and the icon (`emailIcon`) are urls from the configuration,
 * each left out when it is not configured.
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
  emailIcon = '';

  constructor(private readonly initService: InitService) {}

  ngOnInit(): void {
    const config: TenantPartnerWithUs =
      (this.initService.configDetails && this.initService.configDetails.partnerWithUs) || {};

    this.title = config.tittle || config.title || '';
    this.descriptions = Array.isArray(config.description)
      ? config.description.filter(line => typeof line === 'string' && line.trim() !== '')
      : [];
    this.backgroundImage = config.backgroundClip ? `url("${config.backgroundClip}")` : '';
    this.emailIcon = config.emailIcon || '';
  }
}
