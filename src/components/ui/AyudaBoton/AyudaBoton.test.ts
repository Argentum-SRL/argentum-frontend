import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { describe, expect, it } from 'vitest';
import { conNegritas } from '@/data/ayudas';

const COMP_DIR = __dirname;

describe('AyudaBoton (unificado — fase_k1)', () => {
  const tsx = fs.readFileSync(path.join(COMP_DIR, 'AyudaBoton.tsx'), 'utf-8');
  const css = fs.readFileSync(
    path.join(COMP_DIR, 'AyudaBoton.module.css'),
    'utf-8',
  );

  it('AB.1: importa Modal base, usa Info, aria-label exacto, sin footer ni foco forzado', () => {
    expect(tsx).toContain("import Modal from '../Modal/Modal'");
    expect(tsx).toContain("import { Info } from '@/components/ui/icons'");
    expect(tsx).toContain('<Info size={14} />');
    expect(tsx).toContain('`Ver explicación: ${ayuda.titulo}`');
    expect(tsx).toContain('<Modal');
    expect(tsx).toContain('size="sm"');
    expect(tsx).not.toContain('footer=');
    expect(tsx).not.toMatch(/\bautoFocus\b/i);
    expect(tsx).not.toContain('.focus(');
  });

  it(
    'AB.2: el CSS cumple diseño exacto de botón de ayuda (26x26, radio 8px, toque -10px, foco)',
    () => {
    expect(css).toContain('width: 26px;');
    expect(css).toContain('height: 26px;');
    expect(css).toContain('border-radius: 8px;');
    expect(css).toMatch(/::before\s*\{[^}]*inset:\s*-10px;/);
    expect(css).toMatch(/:focus-visible\s*\{[^}]*var\(--focus-ring\)/);
  });

  it('AB.3: conNegritas parte por "**" y devuelve <strong> en los tramos impares', () => {
    const partes = conNegritas('a **b** c');
    expect(Array.isArray(partes)).toBe(true);
    const lista = partes as React.ReactNode[];
    expect(lista).toHaveLength(3);
    expect(lista[0]).toBe('a ');
    expect(React.isValidElement(lista[1])).toBe(true);
    const elem = lista[1] as React.ReactElement<{ children?: React.ReactNode }>;
    expect(elem.type).toBe('strong');
    expect(elem.props.children).toBe('b');
    expect(lista[2]).toBe(' c');

    expect(conNegritas('sin marcas')).toBe('sin marcas');
  });
});
