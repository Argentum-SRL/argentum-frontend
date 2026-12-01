/**
 * Separa el texto en [prefijoConEspacio, ultimaPalabra] normalizando espacios
 * dobles y finales para no generar palabras vacías.
 */
export function partirUltimaPalabra(texto: string): [string, string] {
  const limpio = texto.replace(/\s+/g, ' ').trim();
  if (!limpio) return ['', ''];
  const ultimoEspacio = limpio.lastIndexOf(' ');
  if (ultimoEspacio === -1) return ['', limpio];
  return [limpio.slice(0, ultimoEspacio + 1), limpio.slice(ultimoEspacio + 1)];
}
