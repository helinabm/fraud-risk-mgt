import { Injectable } from '@angular/core';
import { FormGroup, FormControl, Validators, FormArray } from '@angular/forms';

import { IWhistleBlowerReport, NewWhistleBlowerReport } from '../whistle-blower-report.model';

/**
 * A partial Type with required key is used as form input.
 */
type PartialWithRequiredKeyOf<T extends { id: unknown }> = Partial<Omit<T, 'id'>> & { id: T['id'] };

/**
 * Type for createFormGroup and resetForm argument.
 * It accepts IWhistleBlowerReport for edit and NewWhistleBlowerReportFormGroupInput for create.
 */
type WhistleBlowerReportFormGroupInput = IWhistleBlowerReport | PartialWithRequiredKeyOf<NewWhistleBlowerReport>;

type WhistleBlowerReportFormDefaults = Pick<NewWhistleBlowerReport, 'id'>;

type WhistleBlowerReportFormGroupContent = {
  id: FormControl<IWhistleBlowerReport['id'] | NewWhistleBlowerReport['id']>;
  fullName: FormControl<IWhistleBlowerReport['fullName']>;
  genderType: FormControl<IWhistleBlowerReport['genderType']>;
  emailAdress: FormControl<IWhistleBlowerReport['emailAdress']>;
  phone: FormControl<IWhistleBlowerReport['phone']>;
  organization: FormControl<IWhistleBlowerReport['organization']>;
  subject: FormControl<IWhistleBlowerReport['subject']>;
  message: FormControl<IWhistleBlowerReport['message']>;



  
  attachment: FormControl<IWhistleBlowerReport['attachment']>;
  attachmentContentType: FormControl<IWhistleBlowerReport['attachmentContentType']>;
  position: FormControl<IWhistleBlowerReport['position']>;
  zone: FormControl<IWhistleBlowerReport['zone']>;
  description: FormControl<IWhistleBlowerReport['description']>;
  division: FormControl<IWhistleBlowerReport['division']>;
  divisionFraud: FormControl<IWhistleBlowerReport['division']>;
  department: FormControl<IWhistleBlowerReport['department']>;
  departmentFraud: FormControl<IWhistleBlowerReport['department']>;
  branch: FormControl<IWhistleBlowerReport['branch']>;
  branchFraud: FormControl<IWhistleBlowerReport['branch']>;
  region: FormControl<IWhistleBlowerReport['region']>;
  city: FormControl<IWhistleBlowerReport['city']>;
  subCity: FormControl<IWhistleBlowerReport['subCity']>;


 additionalAttachments: FormArray<FormGroup<{ 
  file: FormControl<string | null>;  // Base64 string
  contentType: FormControl<string | null>; // MIME type
}>>;
additionalAttachmentsContentTypes: FormArray<FormControl<string | null>>;



};

export type WhistleBlowerReportFormGroup = FormGroup<WhistleBlowerReportFormGroupContent>;

@Injectable({ providedIn: 'root' })
export class WhistleBlowerReportFormService {
  createWhistleBlowerReportFormGroup(whistleBlowerReport: WhistleBlowerReportFormGroupInput = { id: null }): WhistleBlowerReportFormGroup {
    const whistleBlowerReportRawValue = {
      ...this.getFormDefaults(),
      ...whistleBlowerReport,
    };
    return new FormGroup<WhistleBlowerReportFormGroupContent>({
      id: new FormControl(
        { value: whistleBlowerReportRawValue.id, disabled: true },
        {
          nonNullable: true,
          validators: [Validators.required],
        }
      ),
      fullName: new FormControl(whistleBlowerReportRawValue.fullName),
      genderType: new FormControl(whistleBlowerReportRawValue.genderType),
      emailAdress: new FormControl(whistleBlowerReportRawValue.emailAdress),
      phone: new FormControl(whistleBlowerReportRawValue.phone),
      organization: new FormControl(whistleBlowerReportRawValue.organization),
      subject: new FormControl(whistleBlowerReportRawValue.subject),
      message: new FormControl(whistleBlowerReportRawValue.message,{validators: [Validators.required],}),
      attachment: new FormControl(whistleBlowerReportRawValue.attachment),
      attachmentContentType: new FormControl(whistleBlowerReportRawValue.attachmentContentType),
      position: new FormControl(whistleBlowerReportRawValue.position),
      zone: new FormControl(whistleBlowerReportRawValue.zone),
      description: new FormControl(whistleBlowerReportRawValue.description),
      division: new FormControl(whistleBlowerReportRawValue.division),
      divisionFraud: new FormControl(whistleBlowerReportRawValue.division),
      departmentFraud: new FormControl(whistleBlowerReportRawValue.division),
      department: new FormControl(whistleBlowerReportRawValue.department),
      branch: new FormControl(whistleBlowerReportRawValue.branch),
      branchFraud: new FormControl(whistleBlowerReportRawValue.branch),
      region: new FormControl(whistleBlowerReportRawValue.region),
      city: new FormControl(whistleBlowerReportRawValue.city),
      subCity: new FormControl(whistleBlowerReportRawValue.subCity),
      additionalAttachments: new FormArray(
        ((whistleBlowerReportRawValue.additionalAttachments ?? []) as unknown as { file: string; contentType: string }[]).map(
          (att, index) =>
            new FormGroup({
              file: new FormControl(att.file),  // Ensures it's a string (Base64)
              contentType: new FormControl(
                whistleBlowerReportRawValue.additionalAttachmentsContentTypes?.[index] ?? null
              ),
            })
        )
      ),
      
  
      additionalAttachmentsContentTypes: new FormArray(
        whistleBlowerReportRawValue.additionalAttachmentsContentTypes?.map(
          contentType => new FormControl(contentType)
        ) ?? []
      ),
    });
  }

  // async getWhistleBlowerReport(form: WhistleBlowerReportFormGroup): IWhistleBlowerReport | NewWhistleBlowerReport {
  //   return form.getRawValue() as IWhistleBlowerReport | NewWhistleBlowerReport;
  // }





  async getWhistleBlowerReport(
    form: WhistleBlowerReportFormGroup
  ): Promise<IWhistleBlowerReport | NewWhistleBlowerReport> {
    const rawValue = form.getRawValue();
  
    return {
      ...rawValue,
      
  
      // Ensure additionalAttachments is always an array of file strings
      additionalAttachments: rawValue.additionalAttachments
        .map(att => att.file)
        .filter((file): file is string => file !== null),
  
      // Ensure additionalAttachmentsContentTypes is always an array of strings
      additionalAttachmentsContentTypes: Array.isArray(rawValue.additionalAttachments)
        ? rawValue.additionalAttachments
            .map(att => att.contentType)
            .filter((type): type is string => type !== null)
        : [], // Default to an empty array if not an array

    };
  }


  async convertBlobsToBase64(files: File[]): Promise<{ file: string, contentType: string }[]> {
    const filePromises = files.map(file => 
      new Promise<{ file: string, contentType: string }>((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onloadend = () => {
          resolve({
            file: reader.result as string, // The Base64 encoded file
            contentType: file.type // MIME type
          });
        };
        
        reader.onerror = (error) => reject(error);
  
        // Read the file as Base64
        reader.readAsDataURL(file);
      })
    );
  
    // Wait for all files to be converted to Base64
    return Promise.all(filePromises);
  }


  

  resetForm(form: WhistleBlowerReportFormGroup, whistleBlowerReport: WhistleBlowerReportFormGroupInput): void {
    const whistleBlowerReportRawValue = { ...this.getFormDefaults(), ...whistleBlowerReport };
    form.reset(
      {
        ...whistleBlowerReportRawValue,
        id: { value: whistleBlowerReportRawValue.id, disabled: true },
      } as any /* cast to workaround https://github.com/angular/angular/issues/46458 */
    );
  }

  private getFormDefaults(): WhistleBlowerReportFormDefaults {
    return {
      id: null,
    };
  }
}
