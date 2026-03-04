import { Pipe, PipeTransform } from '@angular/core';

interface LanguageInfo {
  name: string;
  flag?: string;   
  rtl?: boolean;   
  short?: string;
}

@Pipe({ name: 'findLanguageFromKey' })
export class FindLanguageFromKeyPipe implements PipeTransform {
  private languages: { [key: string]: LanguageInfo } = {
    en: { name: 'English', flag: 'gb', short: 'ENG' },
    am: { name: 'Amharic', flag: 'et', short: 'አማርኛ' },
  };

  transform(lang: string, returnWhat?: 'name' | 'flag' | 'short'): string {
    const info = this.languages[lang];
    if (!info) return lang;

    if (returnWhat === 'flag') return info.flag || 'globe';
    if (returnWhat === 'short') return info.short || lang.toUpperCase();
    return info.name;
  }
}
