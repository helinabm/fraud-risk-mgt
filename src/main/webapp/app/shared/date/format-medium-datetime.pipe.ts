import { Pipe, PipeTransform } from '@angular/core';

import dayjs, { Dayjs } from 'dayjs/esm';

@Pipe({
  name: 'formatMediumDatetime',
})
export class FormatMediumDatetimePipe implements PipeTransform {
  transform(value: Dayjs | string | null | undefined): string {
     if (!value) {
      return '';
    }
   const date = typeof value === 'string' ? dayjs(value) : value;
    return date.format('D MMM YYYY HH:mm:ss');
  }
}
