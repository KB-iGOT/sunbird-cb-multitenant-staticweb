import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  CollageImage,
  ImageCollageData,
  ImageCollageStyle,
  PageActiveText,
  PageSection,
} from '../../models/page-config.interface';
import { SectionBadgeComponent } from '../section-badge/section-badge.component';
import { isActive } from '../shared/page-link.directive';

const POSITIONS = ['left', 'center', 'right'];
/** Shapes drawn as a rounded rectangle; anything else ('circle', 'oval', 'pill', none) is the tall oval */
const RECTANGLE_SHAPES = ['rounded', 'square', 'rectangle'];

/**
 * `imageCollageWithText` section: three overlapping tall oval photos on one side, badge,
 * title, paragraphs, a highlighted line and an optional call to action on the other.
 * The call to action is the one of the default theme photo gallery.
 */
@Component({
  selector: 'app-image-collage-text',
  standalone: true,
  imports: [CommonModule, SectionBadgeComponent],
  templateUrl: './image-collage-text.component.html',
  styleUrls: ['./image-collage-text.component.scss'],
})
export class ImageCollageTextComponent implements OnChanges {
  @Input() section: PageSection<ImageCollageData, ImageCollageStyle> | null = null;

  images: (CollageImage & { rounded: boolean })[] = [];
  paragraphs: PageActiveText[] = [];
  highlight: PageActiveText | null = null;

  ngOnChanges(): void {
    const data: ImageCollageData = (this.section && this.section.data) || {};
    // without a position, images take the left, center and right slots in order
    this.images = (data.images || []).filter(isActive).slice(0, POSITIONS.length).map((image, index) => ({
      ...image,
      position: POSITIONS.includes(String(image.position)) ? image.position : POSITIONS[index],
      rounded: RECTANGLE_SHAPES.includes(String(image.shape || '').toLowerCase()),
    }));
    this.paragraphs = (data.paragraphs || []).filter(p => isActive(p) && !!p.text);
    this.highlight = isActive(data.highlightText) && data.highlightText && data.highlightText.text
      ? data.highlightText
      : null;
  }

  get data(): ImageCollageData {
    return (this.section && this.section.data) || {};
  }

  get style(): ImageCollageStyle {
    return (this.section && this.section.styleData) || {};
  }

  get showCta(): boolean {
    return !!this.data.ctaLink && this.data.activeCTAlink !== false;
  }
}
