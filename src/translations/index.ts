import en from './en';
import id from './id';
import type { Translation } from './en';

export type Lang = 'en' | 'id';
export const LANGS: Lang[] = ['en', 'id'];
export const dictionaries: Record<Lang, Translation> = { en, id };
export type { Translation };
