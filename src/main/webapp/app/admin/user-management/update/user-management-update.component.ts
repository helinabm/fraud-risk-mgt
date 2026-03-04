import { Component, OnInit } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

import { LANGUAGES } from 'app/config/language.constants';
import { IUser } from '../user-management.model';
import { UserManagementService } from '../service/user-management.service';
import { TranslateService } from '@ngx-translate/core';
import { RegisterService } from 'app/account/register/register.service';
import { HttpErrorResponse } from '@angular/common/http';

const userTemplate = {} as IUser; 

const newUser: IUser = {
  langKey: 'en',
  activated: true,
} as IUser;

@Component({
  selector: 'jhi-user-mgmt-update',
  templateUrl: './user-management-update.component.html',
})
export class UserManagementUpdateComponent implements OnInit {
  languages = LANGUAGES;
  authorities: string[] = [];
  isSaving = false;

  doNotMatch = false;
  error = false;
  errorEmailExists = false;
  errorUserExists = false;
  success = false;

  isEditMode = false;

  editForm = new FormGroup({ 
    id: new FormControl(userTemplate.id),
    login: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(1),
        Validators.maxLength(50),
        Validators.pattern('^[a-zA-Z0-9!$&*+=?^_`{|}~.-]+@[a-zA-Z0-9-]+(?:\\.[a-zA-Z0-9-]+)*$|^[_.@A-Za-z0-9-]+$'),
      ],
    }),
    firstName: new FormControl(userTemplate.firstName, { validators: [Validators.maxLength(50)] }),
    lastName: new FormControl(userTemplate.lastName, { validators: [Validators.maxLength(50)] }),
    email: new FormControl(userTemplate.email, {
      nonNullable: true,
      validators: [Validators.minLength(5), Validators.maxLength(254), Validators.email],
    }),
    activated: new FormControl(userTemplate.activated, { nonNullable: true }),
    langKey: new FormControl(userTemplate.langKey, { nonNullable: true }),
    authorities: new FormControl(userTemplate.authorities, { nonNullable: true }),
    
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(4), Validators.maxLength(50)],
    }),
    confirmPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(4), Validators.maxLength(50)],
    }),
  });

  constructor(private userService: UserManagementService, private translateService: TranslateService, 
    private route: ActivatedRoute, private registerService: RegisterService) {}

  // ngOnInit(): void {
  //   this.route.data.subscribe(({ user }) => {
  //     if (user) {
  //       this.editForm.reset(user);
  //     } else {
  //       this.editForm.reset(newUser);
  //     }
  //   });
  //   this.userService.authorities().subscribe(authorities => (this.authorities = authorities));
  // }

ngOnInit(): void {
  this.route.data.subscribe(({ user }) => {
    if (user && user.id) {
      // Editing existing user
      this.isEditMode = true;
      this.editForm.reset(user);

      // Remove validators for password fields during edit
      this.editForm.get('password')?.clearValidators();
      this.editForm.get('password')?.updateValueAndValidity();
      this.editForm.get('confirmPassword')?.clearValidators();
      this.editForm.get('confirmPassword')?.updateValueAndValidity();
    } else {
      // Creating new user
      this.isEditMode = false;
      this.editForm.reset(newUser);
    }
  });

  this.userService.authorities().subscribe(authorities => (this.authorities = authorities));
}

  onAuthorityChange(event: any, authority: string): void {
    const authoritiesControl = this.editForm.get('authorities');
    const currentAuthorities: string[] = authoritiesControl?.value || [];

    if (event.target.checked) {
      // Add authority if checked
      if (!currentAuthorities.includes(authority)) {
        currentAuthorities.push(authority);
      }
    } else {
      // Remove authority if unchecked
      const index = currentAuthorities.indexOf(authority);
      if (index > -1) {
        currentAuthorities.splice(index, 1);
      }
    }

    authoritiesControl?.setValue(currentAuthorities);
  }

  previousState(): void {
    window.history.back();
  }

  // save(): void {
  //   this.isSaving = true;
  //   const user = this.editForm.getRawValue();
  //   if (user.id !== null) {
  //     this.userService.update(user).subscribe({
  //       next: () => this.onSaveSuccess(),
  //       error: () => this.onSaveError(),
  //     });
  //   } else {
  //     this.userService.create(user).subscribe({
  //       next: () => this.onSaveSuccess(),
  //       error: () => this.onSaveError(),
  //     });
  //   }
  
  // }
save(): void {
  this.doNotMatch = false;
  this.errorEmailExists = false;
  this.errorUserExists = false;
  this.error = false;
  this.success = false;
  
  // const { password, confirmPassword } = this.editForm.getRawValue();
  
  // if (password !== confirmPassword) {
  //   this.doNotMatch = true;
  //   return;
  // }

  const user = this.editForm.getRawValue();
  if (!this.isEditMode) {
    const { password, confirmPassword } = user;
    if (password !== confirmPassword) {
      this.doNotMatch = true;
      return;
    }
  }
  this.isSaving = true;
  if (user.id !== null) {
    this.userService.update(user).subscribe({
      next: () => this.onSaveSuccess(),
      error: () => this.onSaveError(),
    });
  } else {
    this.userService.create(user).subscribe({
      next: () => this.onSaveSuccess(),
      error: response => this.processError(response),
    });
  }
}
private processError(response: HttpErrorResponse): void {
  if (response.status === 400 && response.error.type === 'LOGIN_ALREADY_USED') {
    this.errorUserExists = true;
  } else if (response.status === 400 && response.error.type === 'EMAIL_ALREADY_USED') {
    this.errorEmailExists = true;
  } else {
    this.error = true;
  }
  this.isSaving = false;
}

  private onSaveSuccess(): void {
    this.isSaving = false;
    this.previousState();
  }

  private onSaveError(): void {
    this.isSaving = false;
  }
}
