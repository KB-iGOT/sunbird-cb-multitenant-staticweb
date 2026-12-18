import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { StatisticFormat } from '../../models/page-config.interface';

/**
 * A count as the form's `format` says to show it.
 * With units, the largest unit the count reaches is used and the count is rounded down to it:
 * units Million (1000000) and Thousand (1000) with suffix "+" turn 20163142 into "20 Million+".
 * A count below every unit, or a format without units, is shown as the plain count: 20163142.
 * Undefined when the value is not a number.
 */
export function formatStatistic(raw: unknown, format?: StatisticFormat | null): string | undefined {
  if (raw === null || raw === undefined || raw === '' || typeof raw === 'boolean') {
    return undefined;
  }
  const count = Number(raw);
  if (!Number.isFinite(count)) {
    return undefined;
  }
  const unit = (format?.units ?? [])
    .filter(u => !!u && Number.isFinite(Number(u.value)) && Number(u.value) > 0)
    .sort((a, b) => Number(b.value) - Number(a.value))
    .find(u => count >= Number(u.value));
  if (!unit) {
    return String(count);
  }
  const label = unit.label ? ` ${unit.label}` : '';
  return `${Math.floor(count / Number(unit.value))}${label}${format?.suffix ?? ''}`;
}

/**
 * Reads the statistics JSON from its full url, as is: the url is absolute, so no base url
 * or proxy is added. Emits null when the call fails, so the configured values stay shown.
 */
@Injectable({ providedIn: 'root' })
export class HeroStatisticsService {
  constructor(private http: HttpClient) {}

  fetch(url: string): Observable<Record<string, unknown> | null> {
    return this.http.get<Record<string, unknown>>(url).pipe(
      map(response => (response && typeof response === 'object' ? response : null)),
      catchError(error => {
        console.warn('Hero statistics API failed, keeping the configured values:', error);
        return of(null);
      }),
    );
  }
}
