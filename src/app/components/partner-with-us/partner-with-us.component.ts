import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Clipboard } from '@angular/cdk/clipboard';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { InitService } from '../../services/init.service';
import { TenantPartnerWithUs, TenantPartnerWithUsLine } from '../../models/tenant.interface';

/** A description line ready to render. */
export type PartnerWithUsLine = Required<TenantPartnerWithUsLine>;

/**
 * A contact line of the card. When the line holds an email address, `email` is that address
 * and `before` / `after` the text around it (for example "(Email: " and ")"); otherwise all three are ''.
 */
export interface PartnerWithUsContactLine extends PartnerWithUsLine {
  before: string;
  email: string;
  after: string;
}

export const DEFAULT_EMAIL_COPIED_MESSAGE = 'Email ID copied';
export const DEFAULT_COPY_EMAIL_LABEL = 'Copy email ID';

/** An email address anywhere in a line; brackets, quotes and punctuation around it are not part of it. */
const EMAIL_IN_TEXT = /[^\s@()<>[\],;:"']+@[^\s@()<>[\],;:"']+\.[^\s@()<>[\],;:"']+/;

const SNACKBAR_DURATION = 2000;

/**
 * Partner-with-us page, styled like the landing page of the theme.
 *
 * Everything comes from the `partnerWithUs` block of the form configuration:
 * - the title (`tittle`, or `title`) is the heading of the navy hero band, and the first
 *   description line is the lead text under it;
 * - the description is split at the first line that ends with ':' (for example
 *   "To explore partnership opportunities, write to:"). The lines before it are the
 *   introduction, that line heads the contact card and the lines after it are the contact
 *   details. Without such a line every line is an introduction paragraph and there is no card;
 * - an email address in a contact line is a button that copies it, with a copy icon on hover,
 *   and shows `emailCopiedMessage` in a snackbar; `copyEmailLabel` is the label of that button;
 * - `backgroundClip` is a pattern faded into the hero, `emailIcon` the icon of the card, shown
 *   white (a built-in envelope when it is not configured).
 * Every line keeps the css class configured for it.
 * Reads the configuration loaded by InitService (APP_INITIALIZER).
 */
@Component({
  selector: 'app-partner-with-us',
  standalone: true,
  imports: [CommonModule, MatSnackBarModule],
  templateUrl: './partner-with-us.component.html',
  styleUrls: ['./partner-with-us.component.scss'],
})
export class PartnerWithUsComponent implements OnInit {
  title = '';
  /** Every description line with text, in order. */
  descriptions: PartnerWithUsLine[] = [];
  /** First introduction line, shown in the hero. */
  lead: PartnerWithUsLine | null = null;
  /** Other introduction lines, shown next to the contact card. */
  paragraphs: PartnerWithUsLine[] = [];
  /** The line ending with ':' that heads the contact card. */
  contactHeading: PartnerWithUsLine | null = null;
  /** Lines after the contact heading. */
  contacts: PartnerWithUsContactLine[] = [];
  backgroundImage = '';
  emailIcon = '';
  emailCopiedMessage = DEFAULT_EMAIL_COPIED_MESSAGE;
  copyEmailLabel = DEFAULT_COPY_EMAIL_LABEL;

  constructor(
    private readonly initService: InitService,
    private readonly snackBar: MatSnackBar,
    private readonly clipboard: Clipboard,
  ) {}

  get hasContactCard(): boolean {
    return !!this.contactHeading || this.contacts.length > 0;
  }

  ngOnInit(): void {
    const config: TenantPartnerWithUs =
      (this.initService.configDetails && this.initService.configDetails.partnerWithUs) || {};

    this.title = config.tittle || config.title || '';
    this.descriptions = Array.isArray(config.description)
      ? config.description.map(toLine).filter((line): line is PartnerWithUsLine => line !== null)
      : [];
    this.backgroundImage = config.backgroundClip ? `url("${config.backgroundClip}")` : '';
    this.emailIcon = config.emailIcon || '';
    this.emailCopiedMessage = textOr(config.emailCopiedMessage, DEFAULT_EMAIL_COPIED_MESSAGE);
    this.copyEmailLabel = textOr(config.copyEmailLabel, DEFAULT_COPY_EMAIL_LABEL);

    const headingIndex = this.descriptions.findIndex(line => line.text.trim().endsWith(':'));
    const intro = headingIndex === -1 ? this.descriptions : this.descriptions.slice(0, headingIndex);
    this.lead = intro.length ? intro[0] : null;
    this.paragraphs = intro.slice(1);
    this.contactHeading = headingIndex === -1 ? null : this.descriptions[headingIndex];
    this.contacts = headingIndex === -1
      ? []
      : this.descriptions.slice(headingIndex + 1).map(line => ({ ...line, ...splitEmail(line.text) }));
  }

  /**
   * Copies the email to the clipboard and shows the configured message in a snackbar.
   * Uses the async clipboard api, and the cdk clipboard (a hidden textarea) where that api
   * is missing or refused, for example outside a secure context.
   */
  copyEmail(email: string): void {
    if (!email) {
      return;
    }
    const notify = () => {
      this.snackBar.open(this.emailCopiedMessage, '', { duration: SNACKBAR_DURATION, panelClass: 'success' });
    };
    const fallback = () => {
      if (this.clipboard.copy(email)) {
        notify();
      }
    };
    const asyncClipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
    if (asyncClipboard && typeof asyncClipboard.writeText === 'function') {
      asyncClipboard.writeText(email).then(notify, fallback);
    } else {
      fallback();
    }
  }
}

/** Turns a description entry (`{ text, class }` or a plain string) into a line; null when it has no text. */
function toLine(entry: unknown): PartnerWithUsLine | null {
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

/** Splits a line around the first email address in it; all '' when it has none. */
function splitEmail(text: string): Pick<PartnerWithUsContactLine, 'before' | 'email' | 'after'> {
  const match = EMAIL_IN_TEXT.exec(text);
  if (!match) {
    return { before: '', email: '', after: '' };
  }
  // a full stop that ends the sentence is not part of the address
  const email = match[0].replace(/\.+$/, '');
  return {
    before: text.slice(0, match.index),
    email,
    after: text.slice(match.index + email.length),
  };
}

/** The trimmed value when it is a non-empty string, otherwise the fallback. */
function textOr(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;
}
