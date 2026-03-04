import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'countryCode' })
export class CountryCodePipe implements PipeTransform {
  transform(value: string | null): string {
    if (!value) return '';
    if (value.startsWith('+251')) return value;
    return `+251${value}`;
  }
}
