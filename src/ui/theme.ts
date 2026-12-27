/** "Neon Gothic" Castle Danger design tokens, taken from the prototype's main artboard. */
export const colors = {
  bg: '#04060e',
  bgDeep: '#03050c',
  panel: 'rgba(9,16,38,0.72)',
  panelSolid: '#0a1024',
  border: 'rgba(96,165,250,0.22)',
  borderStrong: 'rgba(96,165,250,0.45)',
  neon: '#3b82f6',
  neonBright: '#4f9bff',
  neonSoft: '#7cb8ff',
  neonPale: '#a9cdff',
  neonDeep: '#1d4ed8',
  text: '#eef4ff',
  textSoft: '#c9d6ee',
  muted: '#8ea3c8',
  dim: '#6f82a8',
  chrome: ['#ffffff', '#e3e9f3', '#8e9bb2', '#f4f7fb', '#b9c3d4'] as const,
  neonText: ['#cfe3ff', '#5aa2ff', '#1d5fe0', '#7fb8ff'] as const,
  /** Neon finger colours: 1 violet, 2 blue, 3 cyan, 4 silver. */
  fingers: ['#8b5cf6', '#3b82f6', '#22d3ee', '#cbd5e1'],
  /** Notes of a scale's descending form. */
  down: '#fb7185',
  downDeep: '#be123c',
  root: '#e8f0ff',
  ebony: '#0b0d14',
  fret: '#8b9099',
  string: '#cbd5e1',
};

export const fonts = {
  title: 'Cinzel_700Bold',
  titleHeavy: 'Cinzel_800ExtraBold',
  body: 'Saira_400Regular',
  bodyMedium: 'Saira_500Medium',
  bodySemi: 'Saira_600SemiBold',
  label: 'SairaCondensed_600SemiBold',
  labelMedium: 'SairaCondensed_500Medium',
  labelBold: 'SairaCondensed_700Bold',
};

export const glow = (color = colors.neon, radius = 12, opacity = 0.6) => ({
  shadowColor: color,
  shadowOpacity: opacity,
  shadowRadius: radius,
  shadowOffset: { width: 0, height: 0 },
});
