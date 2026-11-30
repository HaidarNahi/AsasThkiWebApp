import { ar } from './ar';
import { en } from './en';
export type Locale = 'ar' | 'en';
export const dict = (l: Locale) => (l === 'ar' ? ar : en);
export const other = (l: Locale): Locale => (l === 'ar' ? 'en' : 'ar');
/** Every internal link goes through here. `path` has no language prefix, such as "/work/narjes/". */
export const href = (l: Locale, path: string) => (l === 'ar' ? path : `/en${path}`);
/** Arabic uses Iraqi month names with Western digits, such as «حزيران 2026». */
export const monthYear = (l: Locale, d: Date) =>
  new Intl.DateTimeFormat(l === 'ar' ? 'ar-IQ-u-nu-latn' : 'en-GB', { month: 'long', year: 'numeric' }).format(d);
