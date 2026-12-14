import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TOOL_TABS, pestanaInicial } from './toolsTabs';

describe('toolsTabs / pestanaInicial', () => {
  it('resuelve la pestaña inicial según permisos y existencia', () => {
    expect(pestanaInicial(null, false)).toBe('conveniencia');
    expect(pestanaInicial('can-afford', false)).toBe('can-afford');
    expect(pestanaInicial('importar-resumen', false)).toBe('conveniencia');
    expect(pestanaInicial('importar-resumen', true)).toBe('importar-resumen');
    expect(pestanaInicial('cualquiera', true)).toBe('conveniencia');
  });

  it('TOOL_TABS mantiene adminOnly únicamente en importar-resumen', () => {
    const soloAdmin = TOOL_TABS.filter((t) => t.adminOnly).map((t) => t.id);
    expect(soloAdmin).toEqual(['importar-resumen']);
    expect(TOOL_TABS.map((t) => t.id)).toEqual([
      'conveniencia',
      'can-afford',
      'importar-resumen',
    ]);
  });

  it('ToolsPage reutiliza SegmentedControl canónico sin sobreescribir el track ni recortar sombras en mobile', () => {
    const pageTsx = fs.readFileSync(path.resolve(__dirname, 'ToolsPage.tsx'), 'utf-8');
    const pageCss = fs.readFileSync(path.resolve(__dirname, 'ToolsPage.module.css'), 'utf-8');

    expect(pageTsx).toContain('SegmentedControl');
    expect(pageTsx).toContain('navCapsule');
    expect(pageTsx).toContain('controlsRowRef');
    expect(pageCss).not.toContain('border-radius: 26px');
    expect(pageCss).not.toContain('backdrop-filter: blur(16px)');
    expect(pageCss).toContain('overflow-x: auto');
    expect(pageCss).toContain('max-width: none');
    expect(pageCss).toContain('width: max-content');
    expect(pageCss).toContain('prefers-reduced-motion: reduce');
  });
});
