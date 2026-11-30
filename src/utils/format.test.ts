import { describe, it, expect } from 'vitest';
import { formatFecha, formatFechaCorta, formatPorcentaje, formatMontoCorto } from './format';

describe('formatFecha', () => {
  it('incluye el año por defecto en formato DD/MM/AAAA', () => {
    expect(formatFecha('2026-11-28')).toBe('28/11/2026');
    expect(formatFecha(new Date(2026, 0, 5))).toBe('05/01/2026');
  });

  it('permite omitir el año con incluirAnio: false (formato DD/MM)', () => {
    expect(formatFecha('2026-11-28', { incluirAnio: false })).toBe('28/11');
    expect(formatFecha(new Date(2026, 0, 5), { incluirAnio: false })).toBe('05/01');
  });

  it('devuelve cadena vacía ante una fecha inválida', () => {
    expect(formatFecha('fecha-invalida')).toBe('');
  });
});

describe('formatFechaCorta', () => {
  const ref2026 = new Date(2026, 10, 29);

  it('omite el año cuando es el año actual (DD/MM)', () => {
    expect(formatFechaCorta('2026-12-03', ref2026)).toBe('03/12');
    expect(formatFechaCorta('2026-01-05T15:30:00', ref2026)).toBe('05/01');
  });

  it('incluye el año cuando es distinto al año actual (DD/MM/AAAA)', () => {
    expect(formatFechaCorta('2027-03-15', ref2026)).toBe('15/03/2027');
    expect(formatFechaCorta('2025-11-28', ref2026)).toBe('28/11/2025');
  });

  it('devuelve cadena vacía ante valores nulos, vacíos o inválidos', () => {
    expect(formatFechaCorta(null, ref2026)).toBe('');
    expect(formatFechaCorta(undefined, ref2026)).toBe('');
    expect(formatFechaCorta('', ref2026)).toBe('');
    expect(formatFechaCorta('no-es-fecha', ref2026)).toBe('');
  });
});

describe('formatPorcentaje', () => {
  it('formatea porcentajes con coma decimal y sin decimales innecesarios', () => {
    expect(formatPorcentaje(10.8)).toBe('10,8%');
    expect(formatPorcentaje(18)).toBe('18%');
    expect(formatPorcentaje(-11.8)).toBe('-11,8%');
  });

  it('soporta la opción de signo explícito', () => {
    expect(formatPorcentaje(12.4, { signo: true })).toBe('+12,4%');
    expect(formatPorcentaje(0, { signo: true })).toBe('0%');
  });
});

describe('formatMontoCorto', () => {
  it('formatea montos cortos en pesos según los ejemplos de C-3', () => {
    expect(formatMontoCorto(1500000, 'ARS')).toBe('$\u00a01,5 M');
    expect(formatMontoCorto(4000000, 'ARS')).toBe('$\u00a04 M');
    expect(formatMontoCorto(750000, 'ARS')).toBe('$\u00a0750 mil');
    expect(formatMontoCorto(950, 'ARS')).toBe('$\u00a0950');
    expect(formatMontoCorto(0, 'ARS')).toBe('$\u00a00');
    expect(formatMontoCorto(-2000000, 'ARS')).toBe('-$\u00a02 M');
    expect(formatMontoCorto(-280000, 'ARS')).toBe('-$\u00a0280 mil');
  });

  it('formatea montos cortos en dólares con prefijo US$', () => {
    expect(formatMontoCorto(1500000, 'USD')).toBe('US$\u00a01,5 M');
    expect(formatMontoCorto(-2000000, 'USD')).toBe('-US$\u00a02 M');
  });
});
