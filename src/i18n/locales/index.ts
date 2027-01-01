import { AppLanguage } from '../languages';
import en from './en';
import nl from './nl';
import ko from './ko';
import ms from './ms';
import ca from './ca';
import ar from './ar';
import lb from './lb';
import tl from './tl';
import pt from './pt';
import de from './de';
import hi from './hi';
import ur from './ur';
import zh from './zh';
import zhTW from './zh-TW';
import tr from './tr';
import ja from './ja';
import ru from './ru';
import uk from './uk';
import el from './el';
import hy from './hy';
import az from './az';
import vi from './vi';
import id from './id';
import fr from './fr';
import it from './it';
import is from './is';
import da from './da';
import no from './no';
import bn from './bn';

export const NON_ES_LANGS = [
  'en',
  'nl',
  'ko',
  'ms',
  'ca',
  'ar',
  'lb',
  'tl',
  'pt',
  'de',
  'hi',
  'ur',
  'zh',
  'zh-TW',
  'tr',
  'ja',
  'ru',
  'uk',
  'el',
  'hy',
  'az',
  'vi',
  'id',
  'fr',
  'it',
  'is',
  'da',
  'no',
  'bn',
] as const;

export type NonEsLanguage = Exclude<AppLanguage, 'es'>;

export const LOCALE_PHRASES: Record<NonEsLanguage, Record<string, string>> = {
  en,
  nl,
  ko,
  ms,
  ca,
  ar,
  lb,
  tl,
  pt,
  de,
  hi,
  ur,
  zh,
  'zh-TW': zhTW,
  tr,
  ja,
  ru,
  uk,
  el,
  hy,
  az,
  vi,
  id,
  fr,
  it,
  is,
  da,
  no,
  bn,
};
