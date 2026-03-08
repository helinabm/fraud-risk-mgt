import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IFraudInvestigationReport } from '../fraud-investigation-report.model';
import { DataUtils } from 'app/core/util/data-util.service';
import { HttpClient, HttpHeaders } from '@angular/common/http';

export interface ReportVersion {
  id: string;
  versionNumber: number;
  uploadedBy: string;
  uploadedAt: Date;
  comments: Array<{
    author?: string;
    text: string;
  }>;
}

export interface LoadingState {
  generatingPdf: boolean;
  generatingDocx: boolean;
  uploading: boolean;
  downloading: string | null;
}

export interface NotificationMessage {
  type: 'success' | 'error';
  message: string;
  timestamp: number;
}

@Component({
  selector: 'jhi-fraud-investigation-report-detail',
  templateUrl: './fraud-investigation-report-detail.component.html',
  styleUrls: ['./fraud-investigation-report-detail.component.scss']
})

export class FraudInvestigationReportDetailComponent implements OnInit {
  fraudInvestigationReport: IFraudInvestigationReport | null = null;
  selectedFile: File | null = null;
  versions: ReportVersion[] = [];
  isLoading = true;
  error: string | null = null;
  notification: NotificationMessage | null = null;
  
  loadingState: LoadingState = {
    generatingPdf: false,
    generatingDocx: false,
    uploading: false,
    downloading: null
  };

  @ViewChild('reportContent', { static: false }) reportContent!: ElementRef<any>;

  constructor(
    protected dataUtils: DataUtils, 
    protected activatedRoute: ActivatedRoute, 
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.loadReportData();
  }

  private loadReportData(): void {
    this.isLoading = true;
    this.error = null;
    
    this.activatedRoute.data.subscribe(({ fraudInvestigationReport }) => {
      this.fraudInvestigationReport = fraudInvestigationReport;
      
      if (this.fraudInvestigationReport?.id) {
        this.loadVersions(this.fraudInvestigationReport.id);
      } else {
        this.isLoading = false;
        this.error = 'Report not found';
      }
    }, (error) => {
      this.isLoading = false;
      this.error = 'Failed to load report data';
      console.error('Error loading report:', error);
    });
  }

  private loadVersions(reportId: string): void {
    this.http.get<ReportVersion[]>(`/api/fraud-investigation-reports/${reportId}/versions`).subscribe({
      next: (versions) => {
        // Process and validate version data
        this.versions = (versions || []).map(version => {
          console.log('Raw version data:', version);
          
          // Handle different comment structures
          let processedComments: Array<{author?: string; text: string}> = [];
          
          if (version.comments) {
            if (Array.isArray(version.comments)) {
              // If comments are already in the expected format
              processedComments = version.comments.map((comment: any) => {
                if (typeof comment === 'string') {
                  // If comment is just a string, convert to object
                  return { text: comment };
                } else if (typeof comment === 'object' && comment !== null) {
                  // If comment is an object, ensure it has the required structure
                  return {
                    author: comment.author || (comment as any).uploadedBy || 'Unknown',
                    text: comment.text || (comment as any).comment || (comment as any).content || 'No comment text'
                  };
                }
                return { text: 'Invalid comment format' };
              });
            } else if (typeof version.comments === 'string') {
              // If comments is a single string, convert to array
              processedComments = [{ text: version.comments }];
            }
          }
          
          return {
            ...version,
            // Ensure uploadedAt is a Date object
            uploadedAt: version.uploadedAt ? new Date(version.uploadedAt) : new Date(),
            // Ensure comments array exists and is properly formatted
            comments: processedComments
          };
        });
        
        console.log('Processed versions with comments:', this.versions);
        console.log('Total comments count:', this.getTotalComments());
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading versions:', error);
        this.versions = [];
        this.isLoading = false;
        // Don't show error for versions failure, just continue with report
      }
    });
  }

  byteSize(base64String: string): string {
    return this.dataUtils.byteSize(base64String);
  }

  getProperty(obj: any, property: string): any {
    return obj?.[property];
  }

  openFile(base64String: string, contentType: string | null | undefined): void {
    try {
      this.dataUtils.openFile(base64String, contentType);
    } catch (error) {
      console.error('Error opening file:', error);
      this.error = 'Failed to open file';
    }
  }

  previousState(): void {
    window.history.back();
  }

  generatePdf(): void {
    const id = this.fraudInvestigationReport?.id;
    if (!id) return;

    this.loadingState.generatingPdf = true;
    this.error = null;
    
    const timestamp = Date.now();
    const headers = new HttpHeaders({
      'Accept': 'application/pdf',
      'Cache-Control': 'no-cache'
    });
    
    this.http.get(`/api/fraud-investigation-reports/${id}/pdf?ts=${timestamp}`, { 
      responseType: 'blob',
      headers: headers
    }).subscribe({
      next: (blob) => {
        this.downloadFile(blob, `fraud-investigation-report-${id}.pdf`);
        this.loadingState.generatingPdf = false;
      },
      error: (error) => {
        console.error('Error generating PDF:', error);
        this.showErrorMessage('Failed to generate PDF. Please check your permissions and try again.');
        this.loadingState.generatingPdf = false;
      }
    });
  }

  generateDocx(): void {
    const id = this.fraudInvestigationReport?.id;
    if (!id) return;

    this.loadingState.generatingDocx = true;
    this.error = null;
    
    const timestamp = Date.now();
    const headers = new HttpHeaders({
      'Accept': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Cache-Control': 'no-cache'
    });
    
    this.http.get(`/api/fraud-investigation-reports/${id}/docx?ts=${timestamp}`, { 
      responseType: 'blob',
      headers: headers
    }).subscribe({
      next: (blob) => {
        this.downloadFile(blob, `fraud-investigation-report-${id}.docx`);
        this.loadingState.generatingDocx = false;
      },
      error: (error) => {
        console.error('Error generating DOCX:', error);
        this.showErrorMessage('Failed to generate Word document. Please check your permissions and try again.');
        this.loadingState.generatingDocx = false;
      }
    });
  }

  private downloadFile(blob: Blob, filename: string): void {
    try {
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading file:', error);
      this.error = 'Failed to download file';
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length) {
      const file = input.files[0];
      
      // Validate file type
      if (file.type !== 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        this.error = 'Please select a valid Word document (.docx)';
        input.value = '';
        return;
      }
      
      // Validate file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        this.error = 'File size must be less than 10MB';
        input.value = '';
        return;
      }
      
      this.selectedFile = file;
      this.error = null;
    }
  }

  uploadVersion(): void {
    const id = this.fraudInvestigationReport?.id;
    if (!id || !this.selectedFile) return;

    this.loadingState.uploading = true;
    this.error = null;
    
    const formData = new FormData();
    formData.append('file', this.selectedFile, this.selectedFile.name);
    
    this.http.post<any>(`/api/fraud-investigation-reports/${id}/version`, formData).subscribe({
      next: (response) => {
        this.loadingState.uploading = false;
        this.selectedFile = null;
        
        // Reset file input
        const fileInput = document.getElementById('fileUpload') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
        
        // Show success message
        const successMessage = `Version v${response.versionNumber} uploaded successfully${response.comments?.length ? ` with ${response.comments.length} comments` : ''}`;
        this.showSuccessMessage(successMessage);
        
        // Reload versions
        this.loadVersions(id);
      },
      error: (error) => {
        console.error('Error uploading version:', error);
        this.showErrorMessage('Failed to upload version. Please try again.');
        this.loadingState.uploading = false;
      }
    });
  }

  downloadVersion(versionId: string): void {
    this.loadingState.downloading = versionId;
    this.error = null;
    
    this.http.get(`/api/fraud-investigation-reports/version/${versionId}/download`, {
      responseType: 'blob'
    }).subscribe({
      next: (blob) => {
        this.downloadFile(blob, `version-${versionId}.docx`);
        this.loadingState.downloading = null;
      },
      error: (error) => {
        console.error('Error downloading version:', error);
        this.error = 'Failed to download version';
        this.loadingState.downloading = null;
      }
    });
  }

  private showSuccessMessage(message: string): void {
    this.notification = {
      type: 'success',
      message: message,
      timestamp: Date.now()
    };
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
      this.notification = null;
    }, 5000);
  }

  private showErrorMessage(message: string): void {
    this.notification = {
      type: 'error',
      message: message,
      timestamp: Date.now()
    };
    
    // Auto-hide after 8 seconds
    setTimeout(() => {
      this.notification = null;
    }, 8000);
  }

  clearNotification(): void {
    this.notification = null;
  }

  clearError(): void {
    this.error = null;
  }

  // TrackBy functions for better performance
  trackByVersionId(index: number, version: ReportVersion): string {
    return version.id;
  }

  trackByCommentIndex(index: number, comment: any): number {
    return index;
  }

  // Helper method to get total comments count
  getTotalComments(): number {
    return this.versions.reduce((total, version) => total + (version.comments?.length || 0), 0);
  }

  // Helper method to check if any loading operation is in progress
  get isAnyLoading(): boolean {
    return this.isLoading || 
           this.loadingState.generatingPdf || 
           this.loadingState.generatingDocx || 
           this.loadingState.uploading || 
           this.loadingState.downloading !== null;
  }

  // Helper method to get loading message
  get loadingMessage(): string {
    if (this.isLoading) return 'Loading report...';
    if (this.loadingState.generatingPdf) return 'Generating PDF...';
    if (this.loadingState.generatingDocx) return 'Generating Word document...';
    if (this.loadingState.uploading) return 'Uploading version...';
    if (this.loadingState.downloading) return 'Downloading version...';
    return '';
  }
}
