import { Platform } from 'react-native';

/** Paleta alinhada com a referência: luz branca, cinzas/lavanda em patamares e sombras ardósia. */
export const C = {
  bg: '#14121f', panel: '#2b2940', panel2: '#3d3a5c', ink: '#f4f4fb', dim: '#9a98b8',
  acc: '#ffc233', red: '#ff5a73', green: '#44d17a', blue: '#4aa8ff',
  light: '#b4b5d3', dk: '#6c6d98', outline: '#0e0c18',
  // rampa da referência (escuro → claro)
  r0: '#2d2c35', r1: '#43434f', r2: '#5e5d6a', r3: '#858493', r4: '#c3c3cf', r5: '#cecece', r6: '#ffffff',
};
export const FONT = Platform.select({ ios: 'Menlo', android: 'monospace', default: '"Courier New", monospace' }) as string;
export const CARD_COL: Record<string, string> = {
  x2: '#3a8fe0', x3: '#7b5bff', swap: '#f0a020', block: '#e0455e', r2: '#35b868', r4: '#14958a',
};

const hex = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
/** f>0 aproxima do branco, f<0 aproxima do preto (para biséis: realce / sombra). */
export function shade(color: string, f: number): string {
  const t = f > 0 ? 255 : 0, a = Math.abs(f);
  return '#' + hex(color).map((v) => Math.round(v + (t - v) * a).toString(16).padStart(2, '0')).join('');
}
export const isLight = (color: string) => { const [r, g, b] = hex(color); return 0.299 * r + 0.587 * g + 0.114 * b > 150; };
