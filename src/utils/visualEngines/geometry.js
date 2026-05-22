/**
 * Geometry visual engine
 * Renders SVG diagrams for geometry concepts (parallelogram area, etc.)
 */

function visible(step, token) {
  if (!step?.reveal?.length) return true;
  return step.reveal.includes(token);
}

export function renderGeometryVisual(visual, options = {}) {
  if (visual.sceneType === "triangle-area-cut") {
    const { base = 8, height = 5 } = visual.params || {};
    const step = visual.steps?.find((item) => item.key === options.stepKey) || null;
    return `
      <svg viewBox="0 0 360 240" width="360" height="240" aria-label="三角形面积图"
        style="display:block;width:min(100%,360px);height:auto;overflow:visible">
        <text x="24" y="24" class="scene-title" fill="#3D2C1E" font-size="16" font-weight="700">三角形</text>
        ${visible(step, "shape")
          ? `<polygon points="180,60 60,200 300,200" class="shape shape--triangle" fill="#AEE7C8" stroke="#2E8B57" stroke-width="3" />`
          : ""}
        ${visible(step, "cut-line")
          ? `<line x1="180" y1="60" x2="180" y2="200" class="cut-line" stroke="#FF8C5A" stroke-width="4" stroke-dasharray="8 6" />`
          : ""}
        ${visible(step, "rectangle-result")
          ? `<rect x="60" y="130" width="120" height="70" class="rectangle-result" fill="#D9ECFF" stroke="#4B8FD9" stroke-width="3" />`
          : ""}
        <text x="180" y="225" class="base-label" fill="#3D2C1E" font-size="15" font-weight="600">底 ${base}</text>
        <text x="195" y="90" class="height-label" fill="#3D2C1E" font-size="15" font-weight="600">高 ${height}</text>
      </svg>
    `;
  }

  if (visual.sceneType === "trapezoid-area-cut") {
    const { topBase = 3, bottomBase = 6, height = 4 } = visual.params || {};
    const step = visual.steps?.find((item) => item.key === options.stepKey) || null;
    const topLeft = 110;
    const topRight = 250;
    const bottomLeft = 50;
    const bottomRight = 310;
    const yTop = 80;
    const yBottom = 200;
    const h = height;
    return `
      <svg viewBox="0 0 360 240" width="360" height="240" aria-label="梯形面积图"
        style="display:block;width:min(100%,360px);height:auto;overflow:visible">
        <text x="24" y="24" class="scene-title" fill="#3D2C1E" font-size="16" font-weight="700">梯形</text>
        ${visible(step, "shape")
          ? `<polygon points="${topLeft},${yTop} ${topRight},${yTop} ${bottomRight},${yBottom} ${bottomLeft},${yBottom}" class="shape shape--trapezoid" fill="#AEE7C8" stroke="#2E8B57" stroke-width="3" />`
          : ""}
        ${visible(step, "cut-line")
          ? `<line x1="${topRight}" y1="${yTop}" x2="${bottomRight}" y2="${yBottom}" class="cut-line" stroke="#FF8C5A" stroke-width="4" stroke-dasharray="8 6" />`
          : ""}
        ${visible(step, "rectangle-result")
          ? `<rect x="${bottomLeft}" y="${yBottom - h}" width="${bottomBase * 30}" height="${h * 20}" class="rectangle-result" fill="#D9ECFF" stroke="#4B8FD9" stroke-width="3" />`
          : ""}
        <text x="180" y="225" class="base-label" fill="#3D2C1E" font-size="15" font-weight="600">上底 ${topBase} 下底 ${bottomBase}</text>
        <text x="280" y="${yTop + 20}" class="height-label" fill="#3D2C1E" font-size="15" font-weight="600">高 ${height}</text>
      </svg>
    `;
  }

  if (visual.sceneType === "cuboid-three-view") {
    const { length = 4, width = 3, height = 2 } = visual.params?.cuboid || {};
    return `
      <svg viewBox="0 0 300 200" width="300" height="200" aria-label="长方体三视图">
        <rect x="20" y="100" width="80" height="60" fill="#E3F2FD" stroke="#1565C0" stroke-width="2"/>
        <text x="60" y="135" text-anchor="middle" fill="#1565C0" font-size="12">正视 (${length}x${height})</text>
        <rect x="110" y="100" width="60" height="60" fill="#E8F5E9" stroke="#2E7D32" stroke-width="2"/>
        <text x="140" y="135" text-anchor="middle" fill="#2E7D32" font-size="12">侧视 (${width}x${height})</text>
        <rect x="200" y="100" width="80" height="60" fill="#FFF3E0" stroke="#E65100" stroke-width="2"/>
        <text x="240" y="135" text-anchor="middle" fill="#E65100" font-size="12">俯视 (${length}x${width})</text>
        <text x="150" y="180" text-anchor="middle" fill="#424242" font-size="11">长:${length} 宽:${width} 高:${height}</text>
      </svg>
    `;
  }

  if (visual.sceneType === "cuboid-net") {
    const { length = 4, width = 3, height = 2 } = visual.params?.cuboid || {};
    const step = visual.steps?.find((item) => item.key === options.stepKey) || null;
    const cell = 30;
    const l = length * cell, w = width * cell, h = height * cell;

    // Layout: top face centered above front face, left/right below front face, bottom face below right face
    // Front face: x=80, y=100, width=l, height=h
    // Top face: x=80, y=100-h-cell, width=l, height=cell (shown above front)
    // Left face: x=80-w-cell, y=100, width=w, height=h
    // Right face: x=80+l+cell, y=100, width=w, height=h
    // Bottom face: x=80+l+cell, y=100+h+cell, width=l, height=cell
    const fx = 80, fy = 100;
    const fx2 = fx + l, fy2 = fy + h;
    const topY = fy - cell - 4;
    const leftX = fx - w - 4;
    const rightX = fx + l + 4;
    const bottomY = fy + h + 4;

    return `
      <svg viewBox="0 0 ${fx + l + w + 120} 300" width="360" height="300" aria-label="长方体展开图"
        style="display:block;width:min(100%,360px);height:auto;overflow:visible">
        <text x="24" y="24" class="scene-title" fill="#3D2C1E" font-size="16" font-weight="700">长方体展开图</text>
        ${visible(step, "shape") || !step ? `
          <rect x="${fx}" y="${fy}" width="${l}" height="${h}" fill="#E3F2FD" stroke="#1565C0" stroke-width="2"/>
          <text x="${fx + l/2}" y="${fy + h/2 + 5}" text-anchor="middle" fill="#1565C0" font-size="11">前面 ${length}x${height}</text>
        ` : ""}
        ${visible(step, "front") || (step && visible(step, "shape")) ? `
          <rect x="${fx}" y="${topY}" width="${l}" height="${cell}" fill="#E8F5E9" stroke="#2E7D32" stroke-width="2"/>
          <text x="${fx + l/2}" y="${topY + cell/2 + 4}" text-anchor="middle" fill="#2E7D32" font-size="10">上面 ${length}x${width}</text>
        ` : ""}
        ${visible(step, "left") || (step && visible(step, "shape")) ? `
          <rect x="${leftX}" y="${fy}" width="${w}" height="${h}" fill="#FFF3E0" stroke="#E65100" stroke-width="2"/>
          <text x="${leftX + w/2}" y="${fy + h/2 + 4}" text-anchor="middle" fill="#E65100" font-size="10">左面 ${width}x${height}</text>
        ` : ""}
        ${visible(step, "right") || (step && visible(step, "shape")) ? `
          <rect x="${rightX}" y="${fy}" width="${w}" height="${h}" fill="#E1F5FE" stroke="#0277BD" stroke-width="2"/>
          <text x="${rightX + w/2}" y="${fy + h/2 + 4}" text-anchor="middle" fill="#0277BD" font-size="10">右面 ${width}x${height}</text>
        ` : ""}
        ${visible(step, "back") || (step && visible(step, "shape")) ? `
          <rect x="${rightX + w + 4}" y="${fy}" width="${l}" height="${h}" fill="#F3E5F5" stroke="#6A1B9A" stroke-width="2"/>
          <text x="${rightX + w + 4 + l/2}" y="${fy + h/2 + 4}" text-anchor="middle" fill="#6A1B9A" font-size="10">后面 ${length}x${height}</text>
        ` : ""}
        ${visible(step, "bottom") || (step && visible(step, "shape")) ? `
          <rect x="${rightX}" y="${bottomY}" width="${l}" height="${cell}" fill="#E8F5E9" stroke="#2E7D32" stroke-width="2"/>
          <text x="${rightX + l/2}" y="${bottomY + cell/2 + 4}" text-anchor="middle" fill="#2E7D32" font-size="10">下面 ${length}x${width}</text>
        ` : ""}
      </svg>
    `;
  }

  if (visual.sceneType === "rotation-diagram") {
    const { shape = "triangle", center = { x: 200, y: 160 }, angle = 90, direction = "clockwise" } = visual.params || {};
    const step = visual.steps?.find((item) => item.key === options.stepKey) || null;

    // Original triangle vertices
    const cx = center.x ?? 200, cy = center.y ?? 160;
    const r = 60;
    const points = [];
    for (let i = 0; i < 3; i++) {
      const a = (i * 120 - 90) * Math.PI / 180;
      points.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
    }
    const pts = points.map((p) => `${p.x},${p.y}`).join(" ");

    // Compute rotated positions
    const dir = direction === "clockwise" ? -1 : 1;
    const rad = (angle * Math.PI / 180) * dir;
    const rotated = points.map((p) => {
      const dx = p.x - cx, dy = p.y - cy;
      return { x: cx + dx * Math.cos(rad) - dy * Math.sin(rad), y: cy + dx * Math.sin(rad) + dy * Math.cos(rad) };
    });
    const rpts = rotated.map((p) => `${p.x},${p.y}`).join(" ");

    return `
      <svg viewBox="0 0 400 320" width="400" height="320" aria-label="图形旋转图"
        style="display:block;width:min(100%,400px);height:auto;overflow:visible">
        <text x="24" y="24" class="scene-title" fill="#3D2C1E" font-size="16" font-weight="700">旋转</text>
        ${visible(step, "shape") || !step ? `
          <polygon points="${pts}" fill="rgba(174,214,241,0.5)" stroke="#1565C0" stroke-width="2" stroke-dasharray="6 4"/>
          <text x="${cx}" y="${cy - 10}" text-anchor="middle" fill="#1565C0" font-size="11">原图形</text>
        ` : ""}
        ${visible(step, "rotated") ? `
          <polygon points="${rpts}" fill="rgba(255,179,71,0.5)" stroke="#E65100" stroke-width="2.5"/>
          <text x="${cx + 80}" y="${cy + 10}" text-anchor="middle" fill="#E65100" font-size="11">旋转后</text>
        ` : ""}
        ${visible(step, "center") ? `
          <circle cx="${cx}" cy="${cy}" r="6" fill="#C62828"/>
          <text x="${cx}" y="${cy + 18}" text-anchor="middle" fill="#C62828" font-size="10">旋转中心</text>
        ` : ""}
        ${visible(step, "path") ? `
          <path d="M ${points[0].x} ${points[0].y} A ${r} ${r} 0 0 ${direction === 'clockwise' ? 0 : 1} ${rotated[0].x} ${rotated[0].y}"
            fill="none" stroke="#FF8C5A" stroke-width="2.5" stroke-dasharray="5 5"/>
        ` : ""}
        <text x="380" y="300" text-anchor="end" fill="#757575" font-size="11">${direction === "clockwise" ? "顺时针" : "逆时针"} ${angle}°</text>
      </svg>
    `;
  }

  if (visual.sceneType === "cube-surface-area") {
    const { edge = 3 } = visual.params || {};
    const area = 6 * edge * edge;
    return `
      <svg viewBox="0 0 280 240" width="280" height="240" aria-label="正方体表面积图"
        style="display:block;width:min(100%,280px);height:auto;overflow:visible">
        <text x="20" y="28" class="scene-title" fill="#3D2C1E" font-size="16" font-weight="700">正方体表面积</text>
        <polygon points="70,80 190,80 230,120 110,120" fill="#E3F2FD" stroke="#1565C0" stroke-width="2"/>
        <polygon points="70,80 70,170 150,210 150,120" fill="#BBDEFB" stroke="#1565C0" stroke-width="2"/>
        <polygon points="190,80 230,120 230,200 190,160" fill="#90CAF9" stroke="#1565C0" stroke-width="2"/>
        <text x="130" y="100" text-anchor="middle" fill="#1565C0" font-size="13" font-weight="600">${edge}</text>
        <text x="130" y="175" text-anchor="middle" fill="#1565C0" font-size="13" font-weight="600">${edge}</text>
        <text x="248" y="155" text-anchor="middle" fill="#1565C0" font-size="13" font-weight="600">${edge}</text>
        <text x="140" y="225" text-anchor="middle" fill="#2E7D32" font-size="14" font-weight="700">表面积 = 6 x ${edge}^2 = ${area}</text>
      </svg>
    `;
  }

  const sceneTypes = [
    "triangle-area-cut", "trapezoid-area-cut", "cuboid-three-view",
    "cuboid-net", "rotation-diagram", "parallelogram-area-cut"
  ];
  if (!sceneTypes.includes(visual.sceneType)) {
    return "";
  }

  if (visual.sceneType === "parallelogram-area-cut") {
    const { base = 6, height = 4, skew = 2 } = visual.params;
    const step = visual.steps?.find((item) => item.key === options.stepKey) || null;

    return `
      <svg
        viewBox="0 0 360 240"
        width="360"
        height="240"
        aria-label="平行四边形面积图"
        style="display:block;width:min(100%,360px);height:auto;overflow:visible"
      >
        <text x="24" y="24" class="scene-title" fill="#3D2C1E" font-size="16" font-weight="700">平行四边形</text>
        ${visible(step, "shape")
          ? `<polygon points="80,180 250,180 210,80 40,80" class="shape shape--parallelogram" fill="#AEE7C8" stroke="#2E8B57" stroke-width="3" />`
          : ""}
        ${visible(step, "cut-line")
          ? `<line x1="80" y1="180" x2="80" y2="80" class="cut-line" stroke="#FF8C5A" stroke-width="4" stroke-dasharray="8 6" />`
          : ""}
        ${visible(step, "rectangle-result")
          ? `<rect x="80" y="80" width="170" height="100" class="rectangle-result" fill="#D9ECFF" stroke="#4B8FD9" stroke-width="3" />`
          : ""}
        <text x="150" y="205" class="base-label" fill="#3D2C1E" font-size="15" font-weight="600">底 ${base}</text>
        <text x="56" y="132" class="height-label" fill="#3D2C1E" font-size="15" font-weight="600">高 ${height}</text>
        <text x="268" y="96" class="skew-label" fill="#6B7280" font-size="13">偏移 ${skew}</text>
      </svg>
    `;
  }
}