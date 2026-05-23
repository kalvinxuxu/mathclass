/**
 * Probability visual renderer
 */

export function renderProbabilityVisual(visual, options = {}) {
  if (visual.sceneType === "probability-balls") {
    const { balls = [], total = 10 } = visual.params || {};
    const boxWidth = Math.min(320, 60 + balls.length * 50);
    const ballR = 18;
    const cols = Math.min(balls.length, 5);
    const rows = Math.ceil(balls.length / cols);

    let ballElements = "";
    let cx = 50, cy = 50;
    for (let i = 0; i < balls.length; i++) {
      const ball = balls[i];
      for (let j = 0; j < Math.min(ball.count, 3); j++) {
        const bx = cx + (i % cols) * 55;
        const by = cy + Math.floor(i / cols) * 55;
        ballElements += `
          <circle cx="${bx}" cy="${by}" r="${ballR}" fill="${ball.color}" stroke="#424242" stroke-width="1.5"/>
          <text x="${bx}" y="${by + 4}" text-anchor="middle" fill="#fff" font-size="10" font-weight="bold">${ball.label[0]}</text>
        `;
      }
    }

    const totalLabel = balls.reduce((s, b) => s + b.count, 0);
    return `
      <svg viewBox="0 0 ${boxWidth} ${rows * 60 + 60}" width="${boxWidth}" height="${rows * 60 + 60}" aria-label="概率摸球图"
        style="display:block;width:min(100%,${boxWidth}px);height:auto;overflow:visible">
        <text x="12" y="24" class="scene-title" fill="#3D2C1E" font-size="14" font-weight="700">盒子里有球</text>
        <rect x="10" y="30" width="${boxWidth - 20}" height="${rows * 55 + 20}" rx="8" fill="#F5F5F5" stroke="#BDBDBD" stroke-width="1.5"/>
        ${ballElements}
        <text x="${boxWidth / 2}" y="${rows * 60 + 52}" text-anchor="middle" fill="#757575" font-size="12">共 ${totalLabel} 个球</text>
      </svg>
    `;
  }

  if (visual.sceneType === "probability-spinner") {
    const { sections = 4, colors = ["#E53935", "#FDD835", "#1E88E5", "#43A047"], highlight = 0, redSections = 1 } = visual.params || {};
    const size = 220;
    const cx = size / 2, cy = size / 2;
    const r = 90;
    const anglePer = 360 / sections;

    let sliceElements = "";
    for (let i = 0; i < sections; i++) {
      const a1 = (i * anglePer - 90) * Math.PI / 180;
      const a2 = ((i + 1) * anglePer - 90) * Math.PI / 180;
      const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      const x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
      const largeArc = anglePer > 180 ? 1 : 0;
      sliceElements += `
        <path d="M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z"
          fill="${colors[i % colors.length]}" stroke="#fff" stroke-width="2"/>
        <text x="${cx + (r * 0.65) * Math.cos((i * anglePer + anglePer / 2 - 90) * Math.PI / 180)}"
          y="${cy + (r * 0.65) * Math.sin((i * anglePer + anglePer / 2 - 90) * Math.PI / 180)}"
          text-anchor="middle" fill="#fff" font-size="13" font-weight="bold">${i + 1}</text>
      `;
    }

    // Pointer triangle at top
    const pointer = `
      <polygon points="${cx},${cy - r - 12} ${cx - 8},${cy - r - 22} ${cx + 8},${cy - r - 22}"
        fill="#C62828" stroke="#C62828" stroke-width="1"/>
    `;

    return `
      <svg viewBox="0 0 ${size} ${size + 30}" width="${size}" height="${size + 30}" aria-label="概率转盘图"
        style="display:block;width:min(100%,${size}px);height:auto;overflow:visible">
        ${sliceElements}
        <circle cx="${cx}" cy="${cy}" r="15" fill="#fff" stroke="#BDBDBD" stroke-width="2"/>
        <circle cx="${cx}" cy="${cy}" r="5" fill="#424242"/>
        ${pointer}
        <text x="${cx}" y="${size + 22}" text-anchor="middle" fill="#757575" font-size="12">红色占 ${redSections}/${sections}</text>
      </svg>
    `;
  }

  return "";
}