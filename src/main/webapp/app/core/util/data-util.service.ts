import { Injectable, NgZone } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { Observable, Observer } from 'rxjs';

export type FileLoadErrorType = 'not.image' | 'could.not.extract';

export interface FileLoadError {
  message: string;
  key: FileLoadErrorType;
  params?: any;
}

/**
 * An utility service for data.
 */
@Injectable({
  providedIn: 'root',
})
export class DataUtils {
  constructor(private ngZone: NgZone) {}
  /**
   * Method to find the byte size of the string provides
   */
  byteSize(base64String: string): string {
    return this.formatAsBytes(this.size(base64String));
  }

  /**
   * Method to open file
   */
  openFile(data: string, contentType: string | null | undefined): void {
    contentType = contentType ?? '';

    const byteCharacters = atob(data);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], {
      type: contentType,
    });
    const fileURL = window.URL.createObjectURL(blob);
    const win = window.open(fileURL);
    win!.onload = function () {
      URL.revokeObjectURL(fileURL);
    };
  }

  /**
   * Sets the base 64 data & file type of the 1st file on the event (event.target.files[0]) in the passed entity object
   * and returns an observable.
   *
   * @param event the object containing the file (at event.target.files[0])
   * @param editForm the form group where the input field is located
   * @param field the field name to set the file's 'base 64 data' on
   * @param isImage boolean representing if the file represented by the event is an image
   * @returns an observable that loads file to form field and completes if successful
   *      or returns error as FileLoadError on failure
   */
  loadFileToForm(event: Event, editForm: FormGroup, field: string, isImage: boolean): Observable<void> {
    return new Observable((observer: Observer<void>) => {
      // Run file processing outside Angular's zone to avoid extension interference
      this.ngZone.runOutsideAngular(() => {
        const eventTarget: HTMLInputElement | null = event.target as HTMLInputElement | null;
        if (eventTarget?.files?.[0]) {
          const file: File = eventTarget.files[0];
          if (isImage && !file.type.startsWith('image/')) {
            this.ngZone.run(() => {
              const error: FileLoadError = {
                message: `File was expected to be an image but was found to be '${file.type}'`,
                key: 'not.image',
                params: { fileType: file.type },
              };
              observer.error(error);
            });
          } else {
            const fieldContentType: string = field + 'ContentType';

            // Add timeout to prevent hanging
            const timeoutId = setTimeout(() => {
              this.ngZone.run(() => {
                const error: FileLoadError = {
                  message: 'File reading timed out',
                  key: 'could.not.extract',
                  params: { event },
                };
                observer.error(error);
              });
            }, 30000); // 30 second timeout

            this.toBase64(file, (base64Data: string) => {
              clearTimeout(timeoutId);
              this.ngZone.run(() => {
                if (base64Data) {
                  editForm.patchValue({
                    [field]: base64Data,
                    [fieldContentType]: file.type,
                  });
                  observer.next();
                  observer.complete();
                } else {
                  const error: FileLoadError = {
                    message: 'Could not convert file to base64',
                    key: 'could.not.extract',
                    params: { event },
                  };
                  observer.error(error);
                }
              });
            });
          }
        } else {
          this.ngZone.run(() => {
            const error: FileLoadError = {
              message: 'Could not extract file',
              key: 'could.not.extract',
              params: { event },
            };
            observer.error(error);
          });
        }
      });
    });
  }

  /**
   * Method to convert the file to base64
   */
  private toBase64(file: File, callback: (base64Data: string) => void): void {
    // Run file reading outside Angular's zone to avoid extension interference
    this.ngZone.runOutsideAngular(() => {
      try {
        const fileReader: FileReader = new FileReader();

        fileReader.onload = (e: ProgressEvent<FileReader>) => {
          this.ngZone.run(() => {
            try {
              if (typeof e.target?.result === 'string') {
                const base64Data: string = e.target.result.substring(e.target.result.indexOf('base64,') + 'base64,'.length);
                callback(base64Data);
              } else {
                console.warn('FileReader result is not a string');
                callback('');
              }
            } catch (error) {
              console.error('Error processing file data:', error);
              callback('');
            }
          });
        };

        fileReader.onerror = (error: ProgressEvent<FileReader>) => {
          this.ngZone.run(() => {
            console.error('FileReader error:', error);
            callback('');
          });
        };

        fileReader.onabort = (error: ProgressEvent<FileReader>) => {
          this.ngZone.run(() => {
            console.error('FileReader aborted:', error);
            callback('');
          });
        };

        // Add a timeout to prevent hanging
        const timeoutId = setTimeout(() => {
          this.ngZone.run(() => {
            console.warn('FileReader timed out');
            fileReader.abort();
            callback('');
          });
        }, 10000); // 10 second timeout

        fileReader.onloadend = () => {
          clearTimeout(timeoutId);
        };

        fileReader.readAsDataURL(file);
      } catch (error) {
        this.ngZone.run(() => {
          console.error('Error initializing FileReader:', error);
          callback('');
        });
      }
    });
  }

  private endsWith(suffix: string, str: string): boolean {
    return str.includes(suffix, str.length - suffix.length);
  }

  private paddingSize(value: string): number {
    if (this.endsWith('==', value)) {
      return 2;
    }
    if (this.endsWith('=', value)) {
      return 1;
    }
    return 0;
  }

  private size(value: string): number {
    return (value.length / 4) * 3 - this.paddingSize(value);
  }

  private formatAsBytes(size: number): string {
    return size.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' bytes'; // NOSONAR
  }
}
