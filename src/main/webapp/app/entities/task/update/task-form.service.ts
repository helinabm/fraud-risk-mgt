import { Injectable } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';

import { ITask, NewTask, TaskSourceType } from '../task.model';

/**
 * A partial Type with required key is used as form input.
 */
type PartialWithRequiredKeyOf<T extends { id: unknown }> = Partial<Omit<T, 'id'>> & { id: T['id'] };

/**
 * Type for createFormGroup and resetForm argument.
 * It accepts ITask for edit and NewTaskFormGroupInput for create.
 */
type TaskFormGroupInput = ITask | PartialWithRequiredKeyOf<NewTask>;

type TaskFormDefaults = Pick<NewTask, 'id'>;

type TaskFormGroupContent = {
  id: FormControl<ITask['id'] | NewTask['id']>;
  title: FormControl<ITask['title']>;
  description: FormControl<ITask['description']>;
  dueDate: FormControl<ITask['dueDate']>;
  attachment: FormControl<ITask['attachment']>;
  attachmentContentType: FormControl<ITask['attachmentContentType']>;
  status: FormControl<ITask['status']>;
  whistleBlowerReport: FormControl<ITask['whistleBlowerReport']>;
  sourceType: FormControl<ITask['sourceType']>;
  auditReferenceId: FormControl<string | null>;
  auditDepartmentDivision: FormControl<string | null>;
  auditReportType: FormControl<string | null>;
  boardMemberName: FormControl<string | null>;
  boardPriorityLevel: FormControl<string | null>;
  boardReportType: FormControl<string | null>;
  policeCaseNumber: FormControl<string | null>;
  reportingOfficerName: FormControl<string | null>;
  policeStationDepartment: FormControl<string | null>;
  officerContactInformation: FormControl<string | null>;
  policeFraudType: FormControl<string | null>;
  branchName: FormControl<string | null>;
  districtName: FormControl<string | null>;
  submitterName: FormControl<string | null>;
  submitterRolePosition: FormControl<string | null>;
  transactionIds: FormControl<string | null>;
  branchFraudType: FormControl<string | null>;
  policeDistrict: FormControl<string | null>;
  policeStation: FormControl<string | null>;
  branch: FormControl<string | null>;
  district: FormControl<string | null>;
};

export type TaskFormGroup = FormGroup<TaskFormGroupContent>;

@Injectable({ providedIn: 'root' })
export class TaskFormService {
  createTaskFormGroup(task: TaskFormGroupInput = { id: null }): TaskFormGroup {
    const taskRawValue = {
      ...this.getFormDefaults(),
      ...task,
    };
    return new FormGroup<TaskFormGroupContent>({
      id: new FormControl(
        { value: taskRawValue.id, disabled: true },
        {
          nonNullable: true,
          validators: [Validators.required],
        }
      ),
      title: new FormControl(taskRawValue.title, {
        validators: [Validators.required],
      }),
      description: new FormControl(taskRawValue.description),
      dueDate: new FormControl(taskRawValue.dueDate),
      attachment: new FormControl(taskRawValue.attachment),
      attachmentContentType: new FormControl(taskRawValue.attachmentContentType),
      status: new FormControl(taskRawValue.status),
      whistleBlowerReport: new FormControl(taskRawValue.whistleBlowerReport),
      sourceType: new FormControl(taskRawValue.sourceType, {
        validators: [Validators.required],
      }),
      auditReferenceId: new FormControl(taskRawValue.auditReferenceId ?? null),
      auditDepartmentDivision: new FormControl(taskRawValue.auditDepartmentDivision ?? null),
      auditReportType: new FormControl(taskRawValue.auditReportType ?? null),
      boardMemberName: new FormControl(taskRawValue.boardMemberName ?? null),
      boardPriorityLevel: new FormControl(taskRawValue.boardPriorityLevel ?? null),
      boardReportType: new FormControl(taskRawValue.boardReportType ?? null),
      policeCaseNumber: new FormControl(taskRawValue.policeCaseNumber ?? null),
      reportingOfficerName: new FormControl(taskRawValue.reportingOfficerName ?? null),
      policeStationDepartment: new FormControl(taskRawValue.policeStationDepartment ?? null),
      officerContactInformation: new FormControl(taskRawValue.officerContactInformation ?? null),
      policeFraudType: new FormControl(taskRawValue.policeFraudType ?? null),
      branchName: new FormControl(taskRawValue.branchName ?? null),
      districtName: new FormControl(taskRawValue.districtName ?? null),
      submitterName: new FormControl(taskRawValue.submitterName ?? null),
      submitterRolePosition: new FormControl(taskRawValue.submitterRolePosition ?? null),
      transactionIds: new FormControl(taskRawValue.transactionIds ?? null),
      branchFraudType: new FormControl(taskRawValue.branchFraudType ?? null),
      policeDistrict: new FormControl(taskRawValue.policeDistrict ?? null),
  policeStation: new FormControl(taskRawValue.policeStation ?? null),
  branch: new FormControl(taskRawValue.branch ?? null),
  district: new FormControl(taskRawValue.district ?? null),
    });
  }

  getTask(form: TaskFormGroup): ITask | NewTask {
    return form.getRawValue() as ITask | NewTask;
  }

  resetForm(form: TaskFormGroup, task: TaskFormGroupInput): void {
    const taskRawValue = { ...this.getFormDefaults(), ...task };
    form.reset(
      {
        ...taskRawValue,
        id: { value: taskRawValue.id, disabled: true },
      } as any /* cast to workaround https://github.com/angular/angular/issues/46458 */
    );
  }

  private getFormDefaults(): TaskFormDefaults {
    return {
      id: null,
    };
  }
}
