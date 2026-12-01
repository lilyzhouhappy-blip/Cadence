import type { TKey, TParams } from '../i18n';
import { isAIError } from './ai';

export function aiErrorText(t: (k: TKey, p?: TParams) => string, err: unknown): string {
  if (!isAIError(err)) return t('error.generic');
  switch (err.kind) {
    case 'not_configured':
      return t('error.notConfigured');
    case 'network':
      return t('error.network');
    case 'timeout':
      return t('error.timeout');
    case 'rate_limited':
      return t('error.rateLimited');
    case 'refused':
      return t('error.refused');
    case 'parse':
      return t('error.parse');
    default:
      return t('error.generic');
  }
}
