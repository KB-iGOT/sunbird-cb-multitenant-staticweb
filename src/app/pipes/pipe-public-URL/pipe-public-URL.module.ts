import { NgModule } from '@angular/core'
import { CommonModule } from '@angular/common'
import { PipePublicURL } from './pipe-public-URL.pipe'

/** For NgModule-based code; the pipe is standalone, so it is imported (not declared) and re-exported. */
@NgModule({
  imports: [
    CommonModule,
    PipePublicURL,
  ],
  exports: [PipePublicURL],
})
export class PipePublicURLModule { }
