import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PasswordStrengthBarComponent } from 'app/account/password/password-strength-bar/password-strength-bar.component';

@NgModule({
  declarations: [PasswordStrengthBarComponent],
  imports: [CommonModule],
  exports: [PasswordStrengthBarComponent],
})
export class SharedAccountModule {}
