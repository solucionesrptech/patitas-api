import { describe, expect, it } from 'vitest';
import { horaPasada } from './reglas.js';

// Diciembre: Santiago está en UTC−3. 17:59 UTC = 14:59 en Santiago.
const a_las_1459 = new Date('2026-12-15T17:59:00Z');
const a_las_1500 = new Date('2026-12-15T18:00:00Z');

describe('horaPasada (America/Santiago)', () => {
  it('a las 14:59 la hora 15:00 todavía no pasó, pero la de 14:00 sí', () => {
    expect(horaPasada('2026-12-15', 15, a_las_1459)).toBe(false);
    expect(horaPasada('2026-12-15', 14, a_las_1459)).toBe(true);
  });

  it('a las 15:00 en punto la hora 15:00 ya pasó', () => {
    expect(horaPasada('2026-12-15', 15, a_las_1500)).toBe(true);
    expect(horaPasada('2026-12-15', 16, a_las_1500)).toBe(false);
  });

  it('días anteriores siempre pasados; días siguientes nunca', () => {
    expect(horaPasada('2026-12-14', 21, a_las_1459)).toBe(true);
    expect(horaPasada('2026-12-16', 10, a_las_1459)).toBe(false);
  });

  it('usa el día de Santiago aunque en UTC ya sea el día siguiente', () => {
    const noche = new Date('2026-12-16T02:30:00Z'); // 23:30 del 15 en Santiago
    expect(horaPasada('2026-12-15', 21, noche)).toBe(true);
    expect(horaPasada('2026-12-16', 10, noche)).toBe(false);
  });
});
