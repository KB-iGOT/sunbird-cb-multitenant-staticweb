import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PageSection, StepTimelineData, StepTimelineStyle, TimelineStep } from '../../models/page-config.interface';
import { isActive } from '../shared/page-link.directive';

/** `stepTimeline` section: numbered step cards joined by a connector line. */
@Component({
  selector: 'app-step-timeline',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './step-timeline.component.html',
  styleUrls: ['./step-timeline.component.scss'],
})
export class StepTimelineComponent implements OnChanges {
  @Input() section: PageSection<StepTimelineData, StepTimelineStyle> | null = null;

  steps: TimelineStep[] = [];

  ngOnChanges(): void {
    const steps = (this.section && this.section.data && this.section.data.steps) || [];
    this.steps = steps.filter(isActive).map(step => ({
      ...step,
      points: (step.points || []).filter(point => isActive(point) && !!point.text),
    }));
  }

  get style(): StepTimelineStyle {
    return (this.section && this.section.styleData) || {};
  }
}
