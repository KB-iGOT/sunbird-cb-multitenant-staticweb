import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InitService } from '../../services/init.service';
import { TenantPartnerWithUs, TenantPartnerWithUsLine } from '../../models/tenant.interface';

/**
 * Partner-with-us page, laid out like the contact-us page: the `partnerWithUs`
 * title as the page heading, then a white card with an email icon and one
 * line (a span with the entry's `class`) per description entry, on a tinted background. The pattern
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
  descriptions: Required<TenantPartnerWithUsLine>[] = [];
  backgroundImage = '';
  emailIcon = '';

  constructor(private readonly initService: InitService) {}

  ngOnInit(): void {
    const config: TenantPartnerWithUs =
      (this.initService.configDetails && this.initService.configDetails.partnerWithUs) || {};

    this.title = config.tittle || config.title || '';
    this.descriptions = Array.isArray(config.description)
      ? config.description.map(toLine).filter((line): line is Required<TenantPartnerWithUsLine> => line !== null)
      : [];
    this.backgroundImage = config.backgroundClip ? `url("${config.backgroundClip}")` : '';
    this.emailIcon = config.emailIcon || '';
  }
}

/** Turns a description entry (`{ text, class }` or a plain string) into a line; null when it has no text. */
function toLine(entry: unknown): Required<TenantPartnerWithUsLine> | null {
  if (typeof entry === 'string') {
    return entry.trim() === '' ? null : { text: entry, class: '' };
  }
  if (!entry || typeof entry !== 'object') {
    return null;
  }
  const { text, class: cssClass } = entry as Partial<TenantPartnerWithUsLine>;
  if (typeof text !== 'string' || text.trim() === '') {
    return null;
  }
  return { text, class: typeof cssClass === 'string' ? cssClass.trim() : '' };
}
