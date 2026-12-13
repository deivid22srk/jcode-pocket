import { useStore } from '../store/useStore';
import { translate, type DictKey } from './index';

export function useT(): (key: DictKey) => string {
  const lang = useStore((s) => s.lang);
  return (key: DictKey) => translate(lang, key);
}
