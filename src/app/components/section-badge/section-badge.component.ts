import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PageBadge } from '../../models/page-config.interface';

/** Pill shown above a section title. Hidden when inactive or empty. */
@Component({
  selector: 'app-section-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span *ngIf="badge && badge.active !== false && badge.text" class="section-badge"
      [style.background-color]="badge.backgroundColor" [style.color]="badge.textColor">{{ badge.text }}</span>
  `,
  styles: [`
    :host { display: contents; }
    .section-badge {
      display: inline-block;
      padding: 6px 14px;
      border-radius: 999px;
      background-color: var(--page-accent-color, #F5B921);
      color: var(--page-heading-color, #1F2A4D);
      font-size: 12px;
      font-weight: 600;
      line-height: 1.4;
    }
  `],
})
export class SectionBadgeComponent {
  @Input() badge: PageBadge | null | undefined = null;
}
