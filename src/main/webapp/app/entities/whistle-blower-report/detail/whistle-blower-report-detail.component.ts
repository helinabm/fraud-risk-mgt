import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { IWhistleBlowerReport } from '../whistle-blower-report.model';
import { DataUtils } from 'app/core/util/data-util.service';

@Component({
  selector: 'jhi-whistle-blower-report-detail',
  templateUrl: './whistle-blower-report-detail.component.html',
})
export class WhistleBlowerReportDetailComponent implements OnInit {
  isDisabled = false;
  private disableTime = 0.5 * 60 * 1000; // 30 minutes in milliseconds

  whistleBlowerReport: IWhistleBlowerReport | null = null;

  constructor(protected dataUtils: DataUtils, protected activatedRoute: ActivatedRoute) {}

  ngOnInit(): void {
    this.checkButtonStatus();
    this.activatedRoute.data.subscribe(({ whistleBlowerReport }) => {
      this.whistleBlowerReport = whistleBlowerReport;
    });
  }
checkButtonStatus(): void {
        const timeStamp = localStorage.getItem('buttonTimestamp');
        if (timeStamp) {
            const currentTime = new Date().getTime();
            if (currentTime - Number(timeStamp) >= this.disableTime) {
                this.isDisabled = true;
            }
        }
    }

    onEditClick(): void {
        // Set the timestamp and disable the button
        localStorage.setItem('buttonTimestamp', new Date().getTime().toString());
        this.isDisabled = true;
    }
  byteSize(base64String: string): string {
    return this.dataUtils.byteSize(base64String);
  }

  openFile(base64String: string, contentType: string | null | undefined): void {
    this.dataUtils.openFile(base64String, contentType);
  }

  previousState(): void {
    window.history.back();
  }
}
