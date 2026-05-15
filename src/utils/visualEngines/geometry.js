/**
 * Geometry visual renderer stub
 * Returns SVG with base/height labels for protocol testing
 */

export function renderGeometryVisual(normalized, options = {}) {
  const { params = {}, annotations = {} } = normalized;
  const { base = 6, height = 4 } = params;

  return `
    <svg viewBox="0 0 300 200" style="width: 100%; max-width: 300px;">
      <rect x="50" y="80" width="${base * 20}" height="${height * 20}"
        fill="#E3F2FD" stroke="#1565C0" stroke-width="2"
        transform="skewX(-${params.skew || 0})"/>
      ${annotations.showBase ? `<text x="140" y="195" text-anchor="middle" fill="#1565C0" font-size="14">底=${base}</text>` : ''}
      ${annotations.showHeight ? `<text x="35" y="100" text-anchor="middle" fill="#1565C0" font-size="14" transform="rotate(-90 35 100)">高=${height}</text>` : ''}
    </svg>
  `;
}