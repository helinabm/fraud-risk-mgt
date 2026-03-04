/* eslint-disable @typescript-eslint/no-unnecessary-condition */
/* eslint-disable @typescript-eslint/member-ordering */
import { Injectable } from '@angular/core';
import { FormGroup, FormControl, Validators, FormArray } from '@angular/forms';

import dayjs from 'dayjs/esm';
import { DATE_TIME_FORMAT } from 'app/config/input.constants';
import { IFraudInvestigationReport, NewFraudInvestigationReport } from '../fraud-investigation-report.model';
import { DataUtils } from 'app/core/util/data-util.service';

/**
 * A partial Type with required key is used as form input.
 */
type PartialWithRequiredKeyOf<T extends { id: unknown }> = Partial<Omit<T, 'id'>> & { id: T['id'] };

/**
 * Type for createFormGroup and resetForm argument.
 * It accepts IFraudInvestigationReport for edit and NewFraudInvestigationReportFormGroupInput for create.
 */
type FraudInvestigationReportFormGroupInput = IFraudInvestigationReport | PartialWithRequiredKeyOf<NewFraudInvestigationReport>;

/**
 * Type that converts some properties for forms.
 */
type FormValueOf<T extends IFraudInvestigationReport | NewFraudInvestigationReport> = Omit<T, 'publicationDate' | 'additionalFindings'> & {
  publicationDate?: string | null;
  additionalFindings?: { text: string; attachment: string | null; attachmentContentType: string | null }[] | null;
};

type FraudInvestigationReportFormRawValue = FormValueOf<IFraudInvestigationReport>;

type NewFraudInvestigationReportFormRawValue = FormValueOf<NewFraudInvestigationReport>;

type FraudInvestigationReportFormDefaults = Pick<NewFraudInvestigationReport, 'id' | 'publicationDate' | 'comments' | 'objectiveComments'>;

type FraudInvestigationReportFormGroupContent = {
  id: FormControl<FraudInvestigationReportFormRawValue['id'] | NewFraudInvestigationReport['id']>;
  title: FormControl<FraudInvestigationReportFormRawValue['title']>;
  executiveSummary: FormControl<FraudInvestigationReportFormRawValue['executiveSummary']>;
  introductionAnnex: FormControl<FraudInvestigationReportFormRawValue['introductionAnnex']>;
  introductionAnnexContentType: FormControl<FraudInvestigationReportFormRawValue['introductionAnnexContentType']>;
  introduction: FormControl<FraudInvestigationReportFormRawValue['introduction']>;
  comments: FormControl<FraudInvestigationReportFormRawValue['comments']>;
  newComment: FormControl<string | null>;
  objective: FormControl<FraudInvestigationReportFormRawValue['objective']>;
  objectiveAnnex: FormControl<FraudInvestigationReportFormRawValue['objectiveAnnex']>;
  objectiveAnnexContentType: FormControl<FraudInvestigationReportFormRawValue['objectiveAnnexContentType']>;
  objectiveComments: FormControl<FraudInvestigationReportFormRawValue['objectiveComments']>;
  newObjectiveComment: FormControl<string | null>;
  scope: FormControl<FraudInvestigationReportFormRawValue['scope']>;
  scopeAnnex: FormControl<FraudInvestigationReportFormRawValue['scopeAnnex']>;
  scopeAnnexContentType: FormControl<FraudInvestigationReportFormRawValue['scopeAnnexContentType']>;
  limitation: FormControl<FraudInvestigationReportFormRawValue['limitation']>;
  limitationAnnex: FormControl<FraudInvestigationReportFormRawValue['limitationAnnex']>;
  limitationAnnexContentType: FormControl<FraudInvestigationReportFormRawValue['limitationAnnexContentType']>;
  methodology: FormControl<FraudInvestigationReportFormRawValue['methodology']>;
  methodologyAnnex: FormControl<FraudInvestigationReportFormRawValue['methodologyAnnex']>;
  methodologyAnnexContentType: FormControl<FraudInvestigationReportFormRawValue['methodologyAnnexContentType']>;
  findingAndAnalysis: FormControl<FraudInvestigationReportFormRawValue['findingAndAnalysis']>;
  // additionalFindings: FormArray<FormControl<string | null>>; // Allow null values
  additionalFindings: FormArray<FormGroup>;
  findingAndAnalysisAnnex: FormControl<FraudInvestigationReportFormRawValue['findingAndAnalysisAnnex']>;
  findingAndAnalysisAnnexContentType: FormControl<FraudInvestigationReportFormRawValue['findingAndAnalysisAnnexContentType']>;
  conclusion: FormControl<FraudInvestigationReportFormRawValue['conclusion']>;

 // additionalAttachments: FormArray<FormGroup<{ file: FormControl<Blob | null>; contentType: FormControl<string | null> }>>;
 additionalAttachments: FormArray<FormGroup<{ 
  file: FormControl<string | null>;  // Base64 string
  contentType: FormControl<string | null>; // MIME type
}>>;
additionalAttachmentsContentTypes: FormArray<FormControl<string | null>>;
  conclusionAnnex: FormControl<FraudInvestigationReportFormRawValue['conclusionAnnex']>;
  conclusionAnnexContentType: FormControl<FraudInvestigationReportFormRawValue['conclusionAnnexContentType']>;
  recommendation: FormControl<FraudInvestigationReportFormRawValue['recommendation']>;
  recommendationAnnex: FormControl<FraudInvestigationReportFormRawValue['recommendationAnnex']>;
  recommendationAnnexContentType: FormControl<FraudInvestigationReportFormRawValue['recommendationAnnexContentType']>;
  nameOfMembers: FormControl<FraudInvestigationReportFormRawValue['nameOfMembers']>;
  signature: FormControl<FraudInvestigationReportFormRawValue['signature']>;
  references: FormControl<FraudInvestigationReportFormRawValue['references']>;
  referencesContentType: FormControl<FraudInvestigationReportFormRawValue['referencesContentType']>;
  publicationDate: FormControl<FraudInvestigationReportFormRawValue['publicationDate']>;
  author: FormControl<FraudInvestigationReportFormRawValue['author']>;
  employee: FormControl<FraudInvestigationReportFormRawValue['employee']>;
  task: FormControl<FraudInvestigationReportFormRawValue['task']>;
  team: FormControl<FraudInvestigationReportFormRawValue['team']>;
  [key: string]: any;
};

export type FraudInvestigationReportFormGroup = FormGroup<FraudInvestigationReportFormGroupContent>;

@Injectable({ providedIn: 'root' })
export class FraudInvestigationReportFormService {
  createFraudInvestigationReportFormGroup(
    fraudInvestigationReport: FraudInvestigationReportFormGroupInput = { id: null }
  ): FraudInvestigationReportFormGroup {
    const fraudInvestigationReportRawValue = this.convertFraudInvestigationReportToFraudInvestigationReportRawValue({
      ...this.getFormDefaults(),
      ...fraudInvestigationReport,
    });
    return new FormGroup<FraudInvestigationReportFormGroupContent>({
      id: new FormControl(
        { value: fraudInvestigationReportRawValue.id, disabled: true },
        {
          nonNullable: true,
          validators: [Validators.required],
        }
      ),
      title: new FormControl(fraudInvestigationReportRawValue.title, {
        validators: [Validators.required],
      }),
      executiveSummary: new FormControl(fraudInvestigationReportRawValue.executiveSummary),
      introductionAnnex: new FormControl(fraudInvestigationReportRawValue.introductionAnnex),
      introductionAnnexContentType: new FormControl(fraudInvestigationReportRawValue.introductionAnnexContentType),
      introduction: new FormControl(fraudInvestigationReportRawValue.introduction, {
        validators: [Validators.required],
      }),
      comments: new FormControl(fraudInvestigationReportRawValue.comments),
      newComment: new FormControl(null),
      objective: new FormControl(fraudInvestigationReportRawValue.objective, {
        validators: [Validators.required],
      }),
      objectiveAnnex: new FormControl(fraudInvestigationReportRawValue.objectiveAnnex),
      objectiveAnnexContentType: new FormControl(fraudInvestigationReportRawValue.objectiveAnnexContentType),
      objectiveComments: new FormControl(fraudInvestigationReportRawValue.objectiveComments),
      newObjectiveComment: new FormControl(null),
      scope: new FormControl(fraudInvestigationReportRawValue.scope),
      scopeAnnex: new FormControl(fraudInvestigationReportRawValue.scopeAnnex),
      scopeAnnexContentType: new FormControl(fraudInvestigationReportRawValue.scopeAnnexContentType),
      limitation: new FormControl(fraudInvestigationReportRawValue.limitation),
      limitationAnnex: new FormControl(fraudInvestigationReportRawValue.limitationAnnex),
      limitationAnnexContentType: new FormControl(fraudInvestigationReportRawValue.limitationAnnexContentType),
      methodology: new FormControl(fraudInvestigationReportRawValue.methodology, {
        validators: [Validators.required],
      }),
      methodologyAnnex: new FormControl(fraudInvestigationReportRawValue.methodologyAnnex),
      methodologyAnnexContentType: new FormControl(fraudInvestigationReportRawValue.methodologyAnnexContentType),
      findingAndAnalysis: new FormControl(fraudInvestigationReportRawValue.findingAndAnalysis),
      /* additionalFindings: new FormArray<FormControl<string | null>>(
        fraudInvestigationReportRawValue.additionalFindings?.map((finding: string) => new FormControl(finding)) ?? []
      ), */

      additionalFindings: new FormArray<FormGroup>(
        (fraudInvestigationReportRawValue.additionalFindings ?? []).map(
          (finding: { text: string; attachment: string | null; attachmentContentType: string | null }) =>
            new FormGroup({
              text: new FormControl(finding.text, Validators.required),
              attachment: new FormControl(finding.attachment),
              attachmentContentType: new FormControl(finding.attachmentContentType),
            })
        )
      ),
      
      findingAndAnalysisAnnex: new FormControl(fraudInvestigationReportRawValue.findingAndAnalysisAnnex),
      findingAndAnalysisAnnexContentType: new FormControl(fraudInvestigationReportRawValue.findingAndAnalysisAnnexContentType),

     // additionalAttachments: new FormArray<FormGroup<{ file: FormControl<Blob | null>; contentType: FormControl<string | null> }>>([]),
    // additionalAttachments: new FormArray<FormGroup<{ file: FormControl<Blob | null>; contentType: FormControl<string | null> }>>([]),
 /*    additionalAttachments: new FormArray(
      fraudInvestigationReportRawValue.additionalAttachments?.map((file, index) =>
        new FormGroup({
          file: new FormControl(file),  // Ensure it's a string (Base64)
          contentType: new FormControl(fraudInvestigationReportRawValue.additionalAttachmentsContentTypes?.[index] ?? null)
        })
      ) ?? [] // Ensure it defaults to an empty array
    ), */
    additionalAttachments: new FormArray(
      ((fraudInvestigationReportRawValue.additionalAttachments ?? []) as unknown as { file: string; contentType: string }[]).map(
        (att, index) =>
          new FormGroup({
            file: new FormControl(att.file),  // Ensures it's a string (Base64)
            contentType: new FormControl(
              fraudInvestigationReportRawValue.additionalAttachmentsContentTypes?.[index] ?? null
            ),
          })
      )
    ),
    

    additionalAttachmentsContentTypes: new FormArray(
      fraudInvestigationReportRawValue.additionalAttachmentsContentTypes?.map(
        contentType => new FormControl(contentType)
      ) ?? []
    ),
    conclusion: new FormControl(fraudInvestigationReportRawValue.conclusion),
      conclusionAnnex: new FormControl(fraudInvestigationReportRawValue.conclusionAnnex),
      conclusionAnnexContentType: new FormControl(fraudInvestigationReportRawValue.conclusionAnnexContentType),
      recommendation: new FormControl(fraudInvestigationReportRawValue.recommendation),
      recommendationAnnex: new FormControl(fraudInvestigationReportRawValue.recommendationAnnex),
      recommendationAnnexContentType: new FormControl(fraudInvestigationReportRawValue.recommendationAnnexContentType),
      nameOfMembers: new FormControl(fraudInvestigationReportRawValue.nameOfMembers),
      signature: new FormControl(fraudInvestigationReportRawValue.signature),
      references: new FormControl(fraudInvestigationReportRawValue.references),
      referencesContentType: new FormControl(fraudInvestigationReportRawValue.referencesContentType),
      publicationDate: new FormControl(fraudInvestigationReportRawValue.publicationDate),
      author: new FormControl(fraudInvestigationReportRawValue.author),
      employee: new FormControl(fraudInvestigationReportRawValue.employee),
      task: new FormControl(fraudInvestigationReportRawValue.task),
      team: new FormControl(fraudInvestigationReportRawValue.team),
    });
  }

  /*   getFraudInvestigationReport(form: FraudInvestigationReportFormGroup): IFraudInvestigationReport | NewFraudInvestigationReport {
    return this.convertFraudInvestigationReportRawValueToFraudInvestigationReport(
      form.getRawValue() as FraudInvestigationReportFormRawValue | NewFraudInvestigationReportFormRawValue
    );
  } */
  // constructor(private dataUtils: DataUtils) {} // Inject DataUtils

  // eslint-disable-next-line @typescript-eslint/require-await
  async getFraudInvestigationReport(
    form: FraudInvestigationReportFormGroup
  ): Promise<IFraudInvestigationReport | NewFraudInvestigationReport> {
    const rawValue = form.getRawValue();
  
    // Base arrays from the attachments FormArray
    const baseFiles = Array.isArray(rawValue.additionalAttachments)
      ? rawValue.additionalAttachments
          .map(att => att.file)
          .filter((file): file is string => typeof file === 'string')
      : [];

    const baseTypes = Array.isArray(rawValue.additionalAttachments)
      ? rawValue.additionalAttachments
          .map(att => att.contentType)
          .filter((type): type is string => typeof type === 'string')
      : [];

    // Per-finding attachments (new: array of attachments per finding)
    const findingFiles = Array.isArray(rawValue.additionalFindings)
      ? rawValue.additionalFindings.flatMap((f: any) =>
          Array.isArray(f?.attachments)
            ? f.attachments
                .map((a: any) => a?.file ?? null)
                .filter((file: unknown): file is string => typeof file === 'string')
            : []
        )
      : [];

    const findingTypes = Array.isArray(rawValue.additionalFindings)
      ? rawValue.additionalFindings.flatMap((f: any) =>
          Array.isArray(f?.attachments)
            ? f.attachments
                .map((a: any) => a?.contentType ?? null)
                .filter((type: unknown): type is string => typeof type === 'string')
            : []
        )
      : [];

    return {
      ...rawValue,
      publicationDate: rawValue.publicationDate
        ? dayjs(rawValue.publicationDate, DATE_TIME_FORMAT)
        : null,

      // Merge attachments from both sources
      additionalAttachments: [...baseFiles, ...findingFiles],

      additionalAttachmentsContentTypes: [...baseTypes, ...findingTypes],

      // Extract texts from findings (persist as string[] as per current API)
      additionalFindings: Array.isArray(rawValue.additionalFindings)
        ? rawValue.additionalFindings
            .filter((finding: any) => finding?.text)
            .map((finding: any) => finding.text)
        : [],
    };
  }
  

// Helper function to convert files to Base64 and extract content type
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


  resetForm(form: FraudInvestigationReportFormGroup, fraudInvestigationReport: FraudInvestigationReportFormGroupInput): void {
    const fraudInvestigationReportRawValue = this.convertFraudInvestigationReportToFraudInvestigationReportRawValue({
      ...this.getFormDefaults(),
      ...fraudInvestigationReport,
    });
    form.reset(
      {
        ...fraudInvestigationReportRawValue,
        id: { value: fraudInvestigationReportRawValue.id, disabled: true },
      } as any /* cast to workaround https://github.com/angular/angular/issues/46458 */
    );
  }

  private getFormDefaults(): FraudInvestigationReportFormDefaults {
    const currentTime = dayjs();

    return {
      id: null,
      publicationDate: currentTime,
      comments: [],
    };
  }

  private convertFraudInvestigationReportRawValueToFraudInvestigationReport(
    rawFraudInvestigationReport: FraudInvestigationReportFormRawValue | NewFraudInvestigationReportFormRawValue
  ): IFraudInvestigationReport | NewFraudInvestigationReport {
    const additionalFindings = Array.isArray(rawFraudInvestigationReport.additionalFindings)
      ? rawFraudInvestigationReport.additionalFindings
          .filter((f: any) => f && typeof f.text === 'string' && f.text.trim() !== '')
          .map((f: any) => f.text)
      : [];

    const additionalAttachments = Array.isArray((rawFraudInvestigationReport as any).additionalAttachments)
      ? (rawFraudInvestigationReport as any).additionalAttachments
          .map((att: any) => att?.file)
          .filter((file: any): file is string => typeof file === 'string')
      : [];

    const additionalAttachmentsContentTypes = Array.isArray((rawFraudInvestigationReport as any).additionalAttachments)
      ? (rawFraudInvestigationReport as any).additionalAttachments
          .map((att: any) => att?.contentType)
          .filter((ct: any): ct is string => typeof ct === 'string')
      : [];

    return {
      ...(rawFraudInvestigationReport as any),
      publicationDate: rawFraudInvestigationReport.publicationDate
        ? dayjs(rawFraudInvestigationReport.publicationDate, DATE_TIME_FORMAT)
        : null,
      additionalFindings,
      additionalAttachments,
      additionalAttachmentsContentTypes,
    };
  }

  private convertFraudInvestigationReportToFraudInvestigationReportRawValue(
    fraudInvestigationReport: IFraudInvestigationReport | (Partial<NewFraudInvestigationReport> & FraudInvestigationReportFormDefaults)
  ): FraudInvestigationReportFormRawValue | PartialWithRequiredKeyOf<NewFraudInvestigationReportFormRawValue> {
    const additionalFindingsRaw = Array.isArray(fraudInvestigationReport.additionalFindings)
      ? (fraudInvestigationReport.additionalFindings as string[]).map(text => ({
          text,
          attachment: null,
          attachmentContentType: null,
        }))
      : null;

    return {
      ...fraudInvestigationReport,
      additionalFindings: additionalFindingsRaw,
      publicationDate: fraudInvestigationReport.publicationDate
        ? fraudInvestigationReport.publicationDate.format(DATE_TIME_FORMAT)
        : undefined,
    };
  }
}
