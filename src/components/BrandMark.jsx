// The WEFIK mark, inline, so it follows the theme and needs no network.
//
// Reproduced from wefik.in: two chevrons forming a W, the lit face in lime
// and the turned face in its shadow. `tone` picks how it sits on what is
// behind it:
//   'brand'  — WEFIK's own lime and shadow. For dark surfaces (the sidebar,
//              the icon tile) where the lime is the point.
//   'accent' — both faces in the current accent, the shadow at reduced
//              opacity. For light surfaces, where raw lime would not read.
//   'on'     — both faces in --on-primary, for use ON an accent-filled tile.
const TONES = {
  brand: ['#a3e635', '#51731a'],
  accent: ['var(--primary)', 'var(--primary)'],
  on: ['var(--on-primary)', 'var(--on-primary)'],
};

export default function BrandMark({ size = 22, tone = 'brand', title, ...rest }) {
  const [lit, shade] = TONES[tone] || TONES.brand;
  // Native box is 155.41 x 89.43; height follows from the width.
  const height = Math.round((size * 89.43) / 155.41);
  return (
    <svg
      viewBox="0 0 155.41 89.43" width={size} height={height}
      role={title ? 'img' : 'presentation'} aria-label={title}
      aria-hidden={title ? undefined : 'true'} focusable="false" {...rest}
    >
      <path fill={lit} d="M116.72,89.43l-1.61-0.92L75.3,65.68L37.2,86.14c-1.91,1.02-4.28,0.16-5.08-1.85L9.34,27.6L0.28,5.05C-1.11,1.59,3-1.46,5.91,0.86L60.8,44.65L82.4,61.87l32.83,26.37L116.72,89.43z" />
      <path fill={shade} fillOpacity={tone === 'brand' ? 1 : 0.55} d="M149.72,0.47c3.21-1.73,6.81,1.56,5.37,4.92l-13.3,31l-19.48,47.96c-0.99,2.44-4.08,3.19-6.08,1.48L91.49,64.67l-23.72-20.2L149.72,0.47z" />
    </svg>
  );
}
