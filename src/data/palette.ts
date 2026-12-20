/** Paleta única del juego: 16 colores. La letra es la que usan las rejillas de src/sprites. */
export const palette = {
  k: { name: 'ink', hex: '#190f1c' },
  d: { name: 'night', hex: '#2f1c31' },
  b: { name: 'earth', hex: '#51303a' },
  r: { name: 'rust', hex: '#a33b22' },
  o: { name: 'ember', hex: '#e8853a' },
  y: { name: 'lamp', hex: '#f9cf63' },
  c: { name: 'paper', hex: '#fbeccb' },
  n: { name: 'sand', hex: '#d9b98a' },
  g: { name: 'moss', hex: '#7fae3f' },
  G: { name: 'swamp', hex: '#2c5f45' },
  t: { name: 'verdigris', hex: '#3fa797' },
  T: { name: 'deep', hex: '#1d4c5c' },
  s: { name: 'steel', hex: '#a9b8bd' },
  S: { name: 'iron', hex: '#59636f' },
  p: { name: 'skin', hex: '#e9a57c' },
  m: { name: 'plum', hex: '#a82e5c' },
} as const;

export type PaletteKey = keyof typeof palette;
