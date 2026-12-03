import { describe, expect, it } from 'vitest';
import { aFechaDb, deFechaDb, diasEntre, fechaSantiago } from './fechas.js';

describe('fechas (America/Santiago)', () => {
  it('usa la fecha local de Santiago, no la UTC', () => {
    // 02:30 UTC del 3 de diciembre = 23:30 del 2 de diciembre en Santiago (UTC−3 en verano).
    expect(fechaSantiago(new Date('2026-12-03T02:30:00Z'))).toBe('2026-12-02');
    expect(fechaSantiago(new Date('2026-12-03T03:30:00Z'))).toBe('2026-12-03');
    // Invierno (UTC−4): 03:30 UTC del 1 de julio = 23:30 del 30 de junio.
    expect(fechaSantiago(new Date('2026-07-01T03:30:00Z'))).toBe('2026-06-30');
  });

  it('convierte ida y vuelta con la columna DATE', () => {
    expect(deFechaDb(aFechaDb('2027-02-28'))).toBe('2027-02-28');
  });

  it('cuenta días entre fechas', () => {
    expect(diasEntre('2026-12-01', '2027-11-30')).toBe(364);
    expect(diasEntre('2026-12-02', '2026-12-01')).toBe(-1);
  });
});
