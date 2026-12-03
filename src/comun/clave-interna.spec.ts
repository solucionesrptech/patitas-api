import { describe, expect, it, vi } from 'vitest';
import { claveInternaMiddleware, claveValida, decidir } from './clave-interna.js';

describe('claveValida', () => {
  it('acepta solo la clave exacta', () => {
    expect(claveValida('abc123', 'abc123')).toBe(true);
    expect(claveValida('abc124', 'abc123')).toBe(false);
    expect(claveValida('abc1234', 'abc123')).toBe(false);
    expect(claveValida('', 'abc123')).toBe(false);
    expect(claveValida(undefined, 'abc123')).toBe(false);
  });
});

describe('decidir', () => {
  it('con clave configurada exige la cabecera correcta', () => {
    expect(decidir('k', { clave: 'k', enVercel: true })).toBe('permitir');
    expect(decidir('x', { clave: 'k', enVercel: true })).toBe('rechazar');
    expect(decidir(undefined, { clave: 'k', enVercel: false })).toBe('rechazar');
  });

  it('sin clave en Vercel falla cerrada', () => {
    expect(decidir(undefined, { enVercel: true })).toBe('sin-configurar');
    expect(decidir('cualquiera', { enVercel: true })).toBe('sin-configurar');
  });

  it('sin clave en local deja pasar', () => {
    expect(decidir(undefined, { enVercel: false })).toBe('permitir');
  });
});

describe('claveInternaMiddleware', () => {
  function simular(cabecera: string | undefined, env: Record<string, string | undefined>) {
    const anterior = { clave: process.env.API_CLAVE_INTERNA, vercel: process.env.VERCEL };
    process.env.API_CLAVE_INTERNA = env.API_CLAVE_INTERNA ?? '';
    if (env.VERCEL) process.env.VERCEL = env.VERCEL;
    else delete process.env.VERCEL;
    const req = { header: () => cabecera } as never;
    const json = vi.fn();
    const res = { status: vi.fn(() => ({ json })) };
    const next = vi.fn();
    claveInternaMiddleware(req, res as never, next);
    process.env.API_CLAVE_INTERNA = anterior.clave;
    if (anterior.vercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = anterior.vercel;
    return { next, status: res.status, json };
  }

  it('responde 403 sin la clave y 200 (next) con ella', () => {
    const sin = simular(undefined, { API_CLAVE_INTERNA: 'secreta', VERCEL: '1' });
    expect(sin.next).not.toHaveBeenCalled();
    expect(sin.status).toHaveBeenCalledWith(403);
    expect(sin.json).toHaveBeenCalledWith({ statusCode: 403, message: 'Acceso no permitido' });

    const con = simular('secreta', { API_CLAVE_INTERNA: 'secreta', VERCEL: '1' });
    expect(con.next).toHaveBeenCalled();
  });

  it('responde 503 en Vercel si falta la variable', () => {
    const r = simular('algo', { VERCEL: '1' });
    expect(r.next).not.toHaveBeenCalled();
    expect(r.status).toHaveBeenCalledWith(503);
  });
});
