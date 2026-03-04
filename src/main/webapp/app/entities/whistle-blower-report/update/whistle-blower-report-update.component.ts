import { ChangeDetectorRef, Component, NgZone, OnInit } from '@angular/core';
import { HttpResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize, map } from 'rxjs/operators';

import { WhistleBlowerReportFormService, WhistleBlowerReportFormGroup } from './whistle-blower-report-form.service';
import { IWhistleBlowerReport } from '../whistle-blower-report.model';
import { WhistleBlowerReportService } from '../service/whistle-blower-report.service';
import { AlertError } from 'app/shared/alert/alert-error.model';
import { EventManager, EventWithContent } from 'app/core/util/event-manager.service';
import { DataUtils, FileLoadError } from 'app/core/util/data-util.service';
import { Gender } from 'app/entities/enumerations/gender.model';
import { IDivision } from 'app/entities/division/division.model';
import { IDepartment } from 'app/entities/department/department.model';
import { IBranch } from 'app/entities/branch/branch.model';
import { IRegion } from 'app/entities/region/region.model';
import { ICity } from 'app/entities/city/city.model';
import { ISubCity } from 'app/entities/sub-city/sub-city.model';
import { DivisionService } from 'app/entities/division/service/division.service';
import { DepartmentService } from 'app/entities/department/service/department.service';
import { BranchService } from 'app/entities/branch/service/branch.service';
import { RegionService } from 'app/entities/region/service/region.service';
import { CityService } from 'app/entities/city/service/city.service';
import { SubCityService } from 'app/entities/sub-city/service/sub-city.service';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TrackingNumberModalComponent } from '../tracking-number-modal.component';
import { MatDialog } from '@angular/material/dialog';
import { FormArray, FormBuilder, Validators } from '@angular/forms';

@Component({
  selector: 'jhi-whistle-blower-report-update',
  templateUrl: './whistle-blower-report-update.component.html',
  styleUrls: ['./whistle-blower-report-update.component.scss']
})
export class WhistleBlowerReportUpdateComponent implements OnInit {
  isSaving = false;
  whistleBlowerReport: IWhistleBlowerReport | null = null;
  genderValues = Object.keys(Gender);
  divisionsSharedCollection: IDivision[] = [];
  departmentsSharedCollection: IDepartment[] = [];
  branchesSharedCollection: IBranch[] = [];
  regionsSharedCollection: IRegion[] = [];
  citiesSharedCollection: ICity[] = [];
  subCitiesSharedCollection: ISubCity[] = [];
  // attachments: File[] = [];

  openSections: Set<string> = new Set([
    'message',
    '',
  ]);


  private sessionDuration = 30 * 60 * 1000;
  private sessionStartTime: number | null = null;
  isDisabled = false;
  private checkInterval: any;
  trackingNumber: string | null | undefined;
  reportType: 'fraud' | 'other' = 'fraud';
  formType: 'fraud' | 'other' = 'fraud';
  showDiv = {
    known: true,
    anonymous: false
  };

  editForm: WhistleBlowerReportFormGroup = this.whistleBlowerReportFormService.createWhistleBlowerReportFormGroup();
  isCbeEmployee = false;
  isFraudOccurCheckbox = false;

  isEditMode = false;

  constructor(

    private router: Router,
    protected dataUtils: DataUtils,
    protected eventManager: EventManager,
    protected whistleBlowerReportService: WhistleBlowerReportService,
    protected whistleBlowerReportFormService: WhistleBlowerReportFormService,
    protected activatedRoute: ActivatedRoute,
    protected divisionService: DivisionService,
    protected departmentService: DepartmentService,
    protected branchService: BranchService,
    protected regionService: RegionService,
    protected cityService: CityService,
    private fb: FormBuilder,
    protected subCityService: SubCityService,
    private ngZone: NgZone,
    private modalService: MatDialog,
    private changeDetectorRef: ChangeDetectorRef
  ) { }

  compareDivision = (o1: IDivision | null, o2: IDivision | null): boolean => this.divisionService.compareDivision(o1, o2);

  compareDepartment = (o1: IDepartment | null, o2: IDepartment | null): boolean => this.departmentService.compareDepartment(o1, o2);

  compareBranch = (o1: IBranch | null, o2: IBranch | null): boolean => this.branchService.compareBranch(o1, o2);

  compareRegion = (o1: IRegion | null, o2: IRegion | null): boolean => this.regionService.compareRegion(o1, o2);

  compareCity = (o1: ICity | null, o2: ICity | null): boolean => this.cityService.compareCity(o1, o2);

  compareSubCity = (o1: ISubCity | null, o2: ISubCity | null): boolean => this.subCityService.compareSubCity(o1, o2);


ngOnInit(): void {
  this.activatedRoute.data
  .subscribe(({ whistleBlowerReport }) => {
    this.whistleBlowerReport = whistleBlowerReport;

/*     if (whistleBlowerReport) {
      this.isEditMode = true;
      // Show only the saved report type
      switch (whistleBlowerReport.reporterType) {
        case 'KNOWN':
          this.showDiv = { known: true, anonymous: false };
          break;
        case 'ANONYMOUS':
          this.showDiv = { known: false, anonymous: true };
          break;
        default:
          this.showDiv = { known: true, anonymous: false }; // fallback
      }
    } else {
      // Default for new report
      this.showDiv = { known: true, anonymous: false };
    } */

      this.isEditMode = !!whistleBlowerReport?.id;

      if(whistleBlowerReport?.reportType === 'ANONYMOUS'){
        this.showDiv = {
          known: false, anonymous: true
        };
      } else {
        this.showDiv = {
          known: true, anonymous: false
        };
      }

      if(this.isEditMode){
        this.isCbeEmployee == !!whistleBlowerReport.division;
        this.isFraudOccurCheckbox = !!whistleBlowerReport.divisionFraud;
      }

    this.updateForm(whistleBlowerReport);
    this.loadRelationshipsOptions();
  });

  this.activatedRoute.queryParams.subscribe(params => {
    this.reportType = (params['reportType'] as 'fraud' || 'other') || 'fraud';
    this.formType = this.reportType;
  });
}

  ngOnDestroy() {
    clearInterval(this.checkInterval); // Clear the interval on component destroy
  }
  startSession() {
    this.sessionStartTime = Date.now();
    localStorage.setItem('sessionStartTime', String(this.sessionStartTime));
    localStorage.removeItem('isButtonDisabled'); // Reset button state
  }
  isSessionExpired(): boolean {
    if (!this.sessionStartTime) {
      this.sessionStartTime = Number(localStorage.getItem('sessionStartTime'));
    }
    return this.sessionStartTime ? (Date.now() - this.sessionStartTime) > this.sessionDuration : true;
  }

  clearSession() {
    this.sessionStartTime = null;
    localStorage.removeItem('sessionStartTime');
    localStorage.removeItem('isButtonDisabled'); // Clear button state
  }
  setButtonDisabledState(isDisabled: boolean) {
    localStorage.setItem('isButtonDisabled', String(isDisabled));
  }

  getButtonDisabledState(): boolean {
    return localStorage.getItem('isButtonDisabled') === 'true';
  }
  private handleSessionExpiration() {
    this.isDisabled = true; // Disable the button
    this.setButtonDisabledState(true); // Persist the disabled state
    this.clearSession(); // Clear session data
    this.router.navigate(['/session-expired']); // Redirect to a session expired page
  }

updateReportType(isKnown: boolean): void {
  if (this.isEditMode) {
    return; // Disable switching in edit mode
  }

  this.showDiv.known = isKnown;
  this.showDiv.anonymous = !isKnown;

  this.editForm.patchValue({
    message: '',
    attachment: undefined,
    attachmentContentType: undefined,
    divisionFraud: null,
    region: null,
    departmentFraud: null,
    city: null,
    branchFraud: null,
  });
}


  toggleDisabled(): void {
    this.ngZone.runOutsideAngular(() => {
      // Run the code that modifies the 'disabled' property outside of Angular's change detection cycle
      this.isDisabled = !this.isDisabled;
    });
  }
  toggleSection(section: string): void {
    if (this.isSectionOpen(section)) {
      this.openSections.delete(section);
    } else {
      this.openSections.add(section);
    }
  }

  isSectionOpen(section: string): boolean {
    return this.openSections.has(section);
  }
  onChangeDivision(): void {
    this.editForm.controls.branch.setValue(null);
    this.getDepartment(this.editForm.controls.division.value?.id);
  }

  onChangeDepartment(): void {
    this.getBranch(this.editForm.controls.department.value?.id);
  }

  onChangeRegion(): void {
    this.editForm.controls.subCity.setValue(null);
    this.getCity(this.editForm.controls.region.value?.id);
  }

  onChangeCity(): void {
    this.getSubCity(this.editForm.controls.city.value?.id);
  }

  byteSize(base64String: string): string {
    return this.dataUtils.byteSize(base64String);
  }

  openFile(base64String: string, contentType: string | null | undefined): void {
    this.dataUtils.openFile(base64String, contentType);
  }

  // setFileData(event: Event, index: number): void {
  //   const file = (event.target as HTMLInputElement).files?.[0];
  // if (file) {
  //   this.attachments[index] = file;
  // }
  // }

  setFileData(event: Event, field: string, isImage: boolean): void {
    this.dataUtils.loadFileToForm(event, this.editForm, field, isImage).subscribe({
      error: (err: FileLoadError) =>
        this.eventManager.broadcast(new EventWithContent<AlertError>('fraudMgtApp.error', { ...err, key: 'error.file.' + err.key })),
    });
  }

  // addAttachment(): void {
  //   const attachment: { file: File | undefined, contentType: string | null } = { file: undefined, contentType: null };
  //   // this.attachments.push(this.editForm.get('attachment'));
  // }

  // removeAttachment(index: number) {
  //   this.attachments.splice(index, 1);
  // }

  previousState(): void {
    window.history.back();
  }


  quillModules = {
    toolbar: [
      ['bold', 'italic', 'underline', 'strike'],
      ['blockquote', 'code-block'],
      [{ list: 'ordered' }, { list: 'bullet' }],
      [{ header: [1, 2, 3, 4, 5, 6, false] }],
      [{ color: [] }, { background: [] }],
      ['link'],
      ['clean'],
    ],
  };



  addAttachment(): void {
    const attachmentsArray = this.editForm.controls['additionalAttachments'] as FormArray;
    attachmentsArray.push(
      this.fb.group({
        file: [null],
        contentType: [null],
      })
    );
  }
  clearAttachment(): void {
    this.editForm.patchValue({
      attachment: null,
      attachmentContentType: null,
    });
    const input = document.getElementById('file_attachment') as HTMLInputElement;
    if (input) input.value = '';
  }

  removeAttachment(index: number): void {
    const attachmentsArray = this.editForm.controls['additionalAttachments'] as FormArray;
    attachmentsArray.removeAt(index);
  }

  onFileSelected(event: any, index: number): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.readAsDataURL(file); // Convert to Base64
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1]; // Remove `data:mime/type;base64,`

        const attachmentsArray = this.editForm.controls['additionalAttachments'] as FormArray;
        attachmentsArray.at(index).patchValue({
          file: base64String, // Store as Base64
          contentType: file.type,
        });
      };
    }
  }
  get additionalAttachments(): FormArray {
    return this.editForm.get('additionalAttachments') as FormArray;
  }



  /*   save(): void {
      this.isSaving = true;
      const whistleBlowerReport = this.whistleBlowerReportFormService.getWhistleBlowerReport(this.editForm);
      if (whistleBlowerReport.id !== null) {
        this.subscribeToSaveResponse(this.whistleBlowerReportService.update(whistleBlowerReport));
      } else {
        this.subscribeToSaveResponse(this.whistleBlowerReportService.create(whistleBlowerReport));
      }
    } */
  async save(): Promise<void> {
    // Mark all controls as touched so validation messages display
    this.editForm.markAllAsTouched();
    this.isSaving = true;
    const whistleBlowerReport = await this.whistleBlowerReportFormService.getWhistleBlowerReport(this.editForm);

    // (whistleBlowerReport as any).phone = `+251${this.editForm.get('phone')?.value}`;


    whistleBlowerReport.trackingNumber = this.whistleBlowerReport?.trackingNumber ?? whistleBlowerReport.trackingNumber;
    // Use reportType directly since it's already set from query params
    whistleBlowerReport.reportType = this.reportType;


    // (whistleBlowerReport as any).reporterType = this.showDiv.known ? 'KNOWN' : 'ANONYMOUS';
    if (whistleBlowerReport.id !== null) {
      this.subscribeToSaveResponse(this.whistleBlowerReportService.update(whistleBlowerReport));
    } else {
      this.subscribeToSaveResponse(this.whistleBlowerReportService.create(whistleBlowerReport));
    }
  }

  protected subscribeToSaveResponse(result: Observable<HttpResponse<IWhistleBlowerReport>>): void {
    result.pipe(finalize(() => this.onSaveFinalize())).subscribe({
      next: (res: HttpResponse<IWhistleBlowerReport>) => {
        const trackingNumber = res.body?.trackingNumber ?? undefined;  // Convert null to undefined
        this.onSaveSuccess(trackingNumber);
      },
      error: () => this.onSaveError(),
    });
  }

  //   protected onSaveSuccess(trackingNumber?: string): void {
  //     if (trackingNumber) {
  //         const userConfirmed = window.confirm(
  //             `Report saved successfully! Your tracking number is: ${trackingNumber}\nPress OK to go back.`
  //         );
  //         if (userConfirmed) {
  //             this.previousState();
  //         }
  //     }
  // }
  /* protected onSaveSuccess(whistleBlowerReport: IWhistleBlowerReport): void {
    this.trackingNumber = whistleBlowerReport.trackingNumber;  // Set the tracking number to display it in the template
    this.previousState();  // Optionally navigate back
  }
   */

  protected onSaveSuccess(trackingNumber?: string | null): void {
    this.openTrackingNumberModal(trackingNumber);
    // this.previousState();  // Go back to the previous page
  }

  protected onSaveError(): void {
    // Api for inheritance.
  }

  /*   private openTrackingNumberModal(trackingNumber?: string | null): void {
      // Open the Material Dialog and pass the data through MAT_DIALOG_DATA
      console.log('Opening modal with trackingNumber:', trackingNumber);  // Add this for debugging
      this.modalService.open(TrackingNumberModalComponent, {
        data: { trackingNumber: trackingNumber ?? undefined }
      });
    } */



  // eslint-disable-next-line @typescript-eslint/member-ordering
  protected onSaveFinalize(): void {
    this.isSaving = false;
    this.changeDetectorRef.detectChanges();
  }

  // eslint-disable-next-line @typescript-eslint/member-ordering
protected updateForm(report: IWhistleBlowerReport): void {
  if (!report) return;

  this.whistleBlowerReport = report;
  this.whistleBlowerReportFormService.resetForm(this.editForm, report);

  const {
    division,
    department,
    branch,
    region,
    city,
    subCity
  } = report;

  if (division) {
    this.divisionsSharedCollection = this.divisionService.addDivisionToCollectionIfMissing(this.divisionsSharedCollection, division);
  }
  if (department) {
    this.departmentsSharedCollection = this.departmentService.addDepartmentToCollectionIfMissing(this.departmentsSharedCollection, department);
  }
  if (branch) {
    this.branchesSharedCollection = this.branchService.addBranchToCollectionIfMissing(this.branchesSharedCollection, branch);
  }
  if (region) {
    this.regionsSharedCollection = this.regionService.addRegionToCollectionIfMissing(this.regionsSharedCollection, region);
  }
  if (city) {
    this.citiesSharedCollection = this.cityService.addCityToCollectionIfMissing(this.citiesSharedCollection, city);
  }
  if (subCity) {
    this.subCitiesSharedCollection = this.subCityService.addSubCityToCollectionIfMissing(this.subCitiesSharedCollection, subCity);
  }
}

  protected loadRelationshipsOptions(): void {
    this.getDivision();
    this.getRegion();
  }


  if(whistleBlowerReport: { additionalAttachments: any[]; }) {
    // Assuming additionalAttachments is an array of strings (e.g., Base64 encoded file strings)
    whistleBlowerReport.additionalAttachments.forEach((att: any) => {
      const group = this.fb.group({
        file: [att], // att is a string, like a Base64 string or file URL
        contentType: ['application/pdf'], // If you don't have contentType, you can leave it empty or assign a default
      });
      this.additionalAttachments.push(group);
    });
  }


  private openTrackingNumberModal(trackingNumber?: string | null): void {
    const dialogRef = this.modalService.open(TrackingNumberModalComponent, {
      data: { trackingNumber: trackingNumber ?? undefined }
    });

    // Optionally handle modal close event
    dialogRef.afterClosed().subscribe(() => {
      this.previousState();  // Only navigate back after the modal is closed
    });
  }
  private getDivision(): void {
    this.divisionService
      .query()
      .pipe(map((res: HttpResponse<IDivision[]>) => res.body ?? []))
      .pipe(
        map((divisions: IDivision[]) =>
          this.divisionService.addDivisionToCollectionIfMissing<IDivision>(divisions, this.whistleBlowerReport?.division)
        )
      )
      .subscribe((divisions: IDivision[]) => (this.divisionsSharedCollection = divisions));
  }

  private getDepartment(divisonId: string | undefined): void {
    this.departmentService
      .query()
      .pipe(map((res: HttpResponse<IDepartment[]>) => res.body ?? []))
      .pipe(
        map((departments: IDepartment[]) =>
          this.departmentService.addDepartmentToCollectionIfMissing<IDepartment>(departments.filter(t => t.division?.id === divisonId!), this.whistleBlowerReport?.department)
        )
      )
      .subscribe((departments: IDepartment[]) => (this.departmentsSharedCollection = departments));
  }

  private getBranch(departmentId: string | undefined): void {
    this.branchService
      .query()
      .pipe(map((res: HttpResponse<IBranch[]>) => res.body ?? []))
      .pipe(
        map((branchs: IBranch[]) =>
          this.branchService.addBranchToCollectionIfMissing<IBranch>(
            branchs.filter(t => t.department?.id === departmentId), this.whistleBlowerReport?.branch)
        )
      )
      .subscribe((branchs: IBranch[]) => (this.branchesSharedCollection = branchs))
  }

  private getRegion(): void {
    this.regionService
      .query()
      .pipe(map((res: HttpResponse<IRegion[]>) => res.body ?? []))
      .pipe(
        map((regions: IRegion[]) => this.regionService.addRegionToCollectionIfMissing<IRegion>(regions, this.whistleBlowerReport?.region))
      )
      .subscribe((regions: IRegion[]) => (this.regionsSharedCollection = regions));
  }

  private getCity(regionId: string | undefined): void {
    this.cityService
      .query()
      .pipe(map((res: HttpResponse<ICity[]>) => res.body ?? []))
      .pipe(
        map((cities: ICity[]) => this.cityService.addCityToCollectionIfMissing<ICity>(
          cities.filter(t => t.region?.id === regionId), this.whistleBlowerReport?.city
        ))
      )
      .subscribe((cities: ICity[]) => (this.citiesSharedCollection = cities))
  }

  private getSubCity(cityId: string | undefined): void {
    this.subCityService
      .query()
      .pipe(map((res: HttpResponse<ISubCity[]>) => res.body ?? []))
      .pipe(
        map((subCities: ISubCity[]) => this.subCityService.addSubCityToCollectionIfMissing<ISubCity>(
          subCities.filter(t => t.city?.id === cityId), this.whistleBlowerReport?.subCity
        ))
      )
      .subscribe((subCities: ISubCity[]) => (this.subCitiesSharedCollection = subCities))
  }
}
