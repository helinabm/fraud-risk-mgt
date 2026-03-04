import { Component, OnInit } from '@angular/core';
import { IWhistleBlowerReport } from 'app/entities/whistle-blower-report/whistle-blower-report.model';
import { WhistleBlowerReportService } from 'app/entities/whistle-blower-report/service/whistle-blower-report.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'jhi-status',
  templateUrl: './status.component.html',
  styleUrls: ['./status.component.scss'],
})
export class StatusComponent implements OnInit {
  whistleBlowerForm: FormGroup | undefined;
  statusMessage?: string;
  additionalInfoRequired = false;
  whistleBlowerReport: IWhistleBlowerReport | null | undefined = null;

  constructor(private formBuilder: FormBuilder, private whistleBlowerService: WhistleBlowerReportService) {}

  ngOnInit(): void {
    this.initWhistleBlowerForm();
  }

  initWhistleBlowerForm(): void {
    this.whistleBlowerForm = this.formBuilder.group({
      trackingNumber: ['', Validators.required],
      additionalInfo: [''],
    });
  }

  getWhistleBlowerByID(id: string): void {
    this.whistleBlowerService.find(id).subscribe(
      response => {
        this.whistleBlowerReport = response.body;
        this.populateWhistleBlowerForm();
        this.checkForAdditionalInfo();
      },
      (error: any) => {
        console.error(`Error fetching whistle blower report:`, error);
      }
    );
  }
  populateWhistleBlowerForm(): void {
    if (this.whistleBlowerReport && this.whistleBlowerForm) {
      this.whistleBlowerForm.patchValue({
        trackingNumber: this.whistleBlowerReport.trackingNumber ?? '',
        fullName: this.whistleBlowerReport.fullName,
        description: this.whistleBlowerReport.description,
        gender: this.whistleBlowerReport.genderType,
        additionalInfo: this.whistleBlowerReport.additionalInfo ?? '', // Populate field if exists
      });
  
      this.additionalInfoRequired = this.whistleBlowerReport.additionalInfoRequired ?? false;
    }
  }

submitAdditionalInfo(): void {
  if (this.whistleBlowerForm?.valid && this.whistleBlowerReport) {
    const updatedReport = { 
      ...this.whistleBlowerReport, 
      additionalInfoResponse: this.whistleBlowerForm.get('additionalInfo')?.value,
      additionalInfoRequired: false, // Mark request as fulfilled
    };

    this.whistleBlowerService.update(updatedReport).subscribe(
      () => {
        // eslint-disable-next-line no-console
        console.log(`Additional info submitted for report ID: ${updatedReport.id}`);
        this.statusMessage = 'Additional information submitted successfully.';
        this.additionalInfoRequired = false; // Hide input after submission
      },
      (error: any) => {
        console.error(`Error updating report:`, error);
        this.statusMessage = 'Error submitting additional information. Please try again.';
      }
    );
  }
}



  
  checkForAdditionalInfo(): void {
    if (this.whistleBlowerReport?.additionalInfoRequired) {
      this.additionalInfoRequired = true;
    }
  }

  searchStatus(): void {
    if (this.whistleBlowerForm?.valid) {
      const trackingNumber = this.whistleBlowerForm.get('trackingNumber')?.value;

      this.whistleBlowerService.findByTrackingNumber(trackingNumber).subscribe(
        (response: IWhistleBlowerReport) => {
          // eslint-disable-next-line no-console
          console.log('API Response:', response);
          this.whistleBlowerReport = response; // Populate the whistleBlowerReport object
          this.statusMessage = undefined; // Clear status message if application found
          this.checkForAdditionalInfo();
        },
        (error: any) => {
          console.error('API Error:', error);
          this.statusMessage = 'No application found with that tracking number.';
          this.whistleBlowerReport = undefined; // Clear whistleBlowerReport data if not found
        }
      );
    } else {
      this.statusMessage = 'Please enter a valid tracking number';
      this.whistleBlowerReport = undefined; // Clear whistleBlowerReport data if input is empty or invalid
    }
  }

  onSubmit(): void {
    this.searchStatus(); // Call the searchStatus method
  }
}
