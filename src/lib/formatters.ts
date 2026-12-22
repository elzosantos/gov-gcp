import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { CurrencyCode } from '@/types';

export function formatCurrency(
  amountUsd: number,
  currency: CurrencyCode,
  usdToBrlRate = 5.85,
): string {
  const value = currency === 'BRL' ? amountUsd * usdToBrlRate : amountUsd;
  return new Intl.NumberFormat(currency === 'BRL' ? 'pt-BR' : 'en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value: number, maximumFractionDigits = 1): string {
  return new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits,
  }).format(value);
}

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatGigabytes(gigabytes: number): string {
  if (gigabytes >= 1024) {
    return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(gigabytes / 1024)} TB`;
  }
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(gigabytes)} GB`;
}

export function formatDateTimePtBr(isoDate: string): string {
  return format(new Date(isoDate), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
}

export function formatRelativeTimePtBr(isoDate: string): string {
  return formatDistanceToNow(new Date(isoDate), {
    addSuffix: true,
    locale: ptBR,
  });
}
