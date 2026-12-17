import { Component, Inject } from '@angular/core'
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog'

/**
 * The 'zohoform' view of the learner portal's DialogBoxComponent (@ws/app),
 * which is not available in this app. Markup and styles are unchanged.
 */
@Component({
  selector: 'app-zoho-dialog',
  templateUrl: './zoho-dialog.component.html',
  styleUrls: ['./zoho-dialog.component.scss'],
  standalone: false,
})
export class ZohoDialogComponent {
  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { view: string, value?: any },
    public dialogRef: MatDialogRef<ZohoDialogComponent>,
  ) {}

  dialogClose(): void {
    this.dialogRef.close()
  }
}
