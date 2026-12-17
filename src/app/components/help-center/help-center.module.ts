import { NgModule } from '@angular/core'
import { CommonModule } from '@angular/common'

import { ReactiveFormsModule } from '@angular/forms'
import { HelpCenterComponent } from './help-center/help-center/help-center.component'
import { SuppotSectionComponent } from './help-center/suppot-section/suppot-section.component'
import { ZohoDialogComponent } from './zoho-dialog/zoho-dialog.component'
import { MatIconModule } from '@angular/material/icon'
import { MatDialogModule } from '@angular/material/dialog'
import { MatSnackBarModule } from '@angular/material/snack-bar'

// HelpCenterRoutingModule is not imported here: the page is rendered inside the
// theme (header and footer stay), and its '' child route would take over the root route.
@NgModule({
  declarations: [HelpCenterComponent, SuppotSectionComponent, ZohoDialogComponent], imports: [CommonModule,
    ReactiveFormsModule,
    MatIconModule,
    MatDialogModule,
    MatSnackBarModule],
  exports: [HelpCenterComponent],
})
export class HelpCenterModule { }
