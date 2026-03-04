import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';

import { SharedModule } from 'app/shared/shared.module';
import { THTEMETOGGLE_ROUTE } from './theme-toggle.route';
import { ThemeToggleComponent } from './theme-toggle.component';

@NgModule({
  imports: [SharedModule, RouterModule.forChild([THTEMETOGGLE_ROUTE])],
  // declarations: [ThemeToggleComponent],
})
export class ThemeToggleModule {}
