function matchNumber(text, pattern) {
  const matched = text.match(pattern);
  if (!matched) return null;
  return Number(matched[1]);
}

function buildParallelogramVisual(question) {
  const prompt = question?.prompt || question?.question || "";
  const base = matchNumber(prompt, /底[是为]?\s*(\d+(?:\.\d+)?)/);
  const height = matchNumber(prompt, /高[是为]?\s*(\d+(?:\.\d+)?)/);

  return {
    domain: "geometry",
    sceneType: "parallelogram-area-cut",
    params: {
      base: base ?? 6,
      height: height ?? 4,
      skew: 2,
    },
    annotations: {
      showBase: true,
      showHeight: true,
    },
  };
}

function buildSetVisual(question) {
  const prompt = question?.prompt || question?.question || "";
  const likes = [...prompt.matchAll(/喜欢(.+?)的有\s*(\d+(?:\.\d+)?)/g)];
  const overlap = matchNumber(prompt, /(?:两样|两个班|两项|都参加|都喜欢|重叠).*?(\d+(?:\.\d+)?)/);

  const firstLabel = likes[0]?.[1] || "集合A";
  const firstCount = likes[0]?.[2] || "";
  const secondLabel = likes[1]?.[1] || "集合B";
  const secondCount = likes[1]?.[2] || "";

  return {
    domain: "set",
    sceneType: "venn-two-groups",
    params: {
      sets: [
        { label: `${firstLabel}${firstCount ? ` ${firstCount}人` : ""}`.trim(), x: 110, y: 150, r: 80 },
        { label: `${secondLabel}${secondCount ? ` ${secondCount}人` : ""}`.trim(), x: 190, y: 150, r: 80 },
      ],
      highlight: "overlap",
      overlapLabel: overlap ? `${overlap}人` : "重叠部分",
    },
  };
}

function buildCoordinateVisual(question) {
  const prompt = question?.prompt || question?.question || "";
  const points = [...prompt.matchAll(/([A-Z])?\s*\(?(\d+(?:\.\d+)?)\s*[，,]\s*(\d+(?:\.\d+)?)\)?/g)]
    .map((matched, index) => ({
      label: matched[1] || String.fromCharCode(65 + index),
      x: Number(matched[2]),
      y: Number(matched[3]),
    }))
    .slice(0, 4);

  return {
    domain: "coordinate",
    sceneType: "coordinate-grid-basic",
    params: {
      points: points.length > 0 ? points : [{ label: "A", x: 4, y: 5 }],
      gridSize: 8,
    },
  };
}

function buildCuboidSurfaceVisual(question) {
  const prompt = question?.prompt || question?.question || "";
  const edge = matchNumber(prompt, /棱长[是为]?\s*(\d+(?:\.\d+)?)/);
  if (edge != null) {
    return {
      domain: "geometry",
      sceneType: "cube-surface-area",
      params: { edge },
    };
  }

  const length = matchNumber(prompt, /长[是为]?\s*(\d+(?:\.\d+)?)/);
  const width = matchNumber(prompt, /宽[是为]?\s*(\d+(?:\.\d+)?)/);
  const height = matchNumber(prompt, /高[是为]?\s*(\d+(?:\.\d+)?)/);
  if (length == null || width == null || height == null) {
    return null;
  }

  return {
    domain: "geometry",
    sceneType: "cuboid",
    params: {
      length,
      width,
      height,
      showFaces: true,
      showSurfaceArea: true,
    },
  };
}

function buildCuboidVolumeVisual(question) {
  const prompt = question?.prompt || question?.question || "";
  const edge = matchNumber(prompt, /棱长[是为]?\s*(\d+(?:\.\d+)?)/);
  if (edge != null) {
    return {
      domain: "geometry",
      sceneType: "cuboid",
      params: {
        length: edge,
        width: edge,
        height: edge,
        showVolume: true,
      },
    };
  }

  const length = matchNumber(prompt, /长[是为]?\s*(\d+(?:\.\d+)?)/);
  const width = matchNumber(prompt, /宽[是为]?\s*(\d+(?:\.\d+)?)/);
  const height = matchNumber(prompt, /高[是为]?\s*(\d+(?:\.\d+)?)/);
  if (length == null || width == null || height == null) {
    return null;
  }

  return {
    domain: "geometry",
    sceneType: "cuboid",
    params: {
      length,
      width,
      height,
      showVolume: true,
    },
  };
}

function buildProbabilityVisual(question) {
  const prompt = question?.prompt || question?.question || "";
  const redMatch = prompt.match(/(\d+)\s*个?[红赤]球/);
  const yellowMatch = prompt.match(/(\d+)\s*个?[黄]球/);
  const blueMatch = prompt.match(/(\d+)\s*个?[蓝]球/);
  const greenMatch = prompt.match(/(\d+)\s*个?[绿]球/);
  const whiteMatch = prompt.match(/(\d+)\s*个?[白]球/);
  const blackMatch = prompt.match(/(\d+)\s*个?[黑]球/);
  const totalMatch = prompt.match(/共\s*(\d+)\s*个球/);
  const total = totalMatch ? Number(totalMatch[1]) : null;

  const balls = [];
  if (redMatch) balls.push({ color: "#E53935", count: Number(redMatch[1]), label: "红球" });
  if (yellowMatch) balls.push({ color: "#FDD835", count: Number(yellowMatch[1]), label: "黄球" });
  if (blueMatch) balls.push({ color: "#1E88E5", count: Number(blueMatch[1]), label: "蓝球" });
  if (greenMatch) balls.push({ color: "#43A047", count: Number(greenMatch[1]), label: "绿球" });
  if (whiteMatch) balls.push({ color: "#EEEEEE", count: Number(whiteMatch[1]), label: "白球" });
  if (blackMatch) balls.push({ color: "#424242", count: Number(blackMatch[1]), label: "黑球" });

  if (balls.length === 0) {
    balls.push({ color: "#E53935", count: 5, label: "红球" });
    balls.push({ color: "#FDD835", count: 3, label: "黄球" });
  }

  const spinnerMatch = prompt.match(/转盘平均分成\s*(\d+)\s*份/);
  if (spinnerMatch) {
    const sections = Number(spinnerMatch[1]);
    const redSections = prompt.match(/红[色色区域占]*\s*(\d+)\s*份/);
    return {
      domain: "probability",
      sceneType: "probability-spinner",
      params: {
        sections,
        colors: ["#E53935", "#FDD835", "#1E88E5", "#43A047"],
        highlight: prompt.includes("红") ? 0 : 0,
        redSections: redSections ? Number(redSections[1]) : 1,
      },
    };
  }

  return {
    domain: "probability",
    sceneType: "probability-balls",
    params: { balls, total: total ?? balls.reduce((s, b) => s + b.count, 0) },
  };
}

function buildRotationVisual(question) {
  const prompt = question?.prompt || question?.question || "";
  const angleMatch = prompt.match(/旋转\s*(\d+)\s*度/);
  const angle = angleMatch ? Number(angleMatch[1]) : 90;
  const direction = prompt.includes("顺时针") ? "clockwise" : "counterclockwise";
  const shapeMatch = prompt.match(/三角形|正方形|圆形|平行四边形/);
  let shape = "triangle";
  if (shapeMatch) {
    if (shapeMatch[0].includes("正方")) shape = "square";
    else if (shapeMatch[0].includes("圆")) shape = "circle";
    else if (shapeMatch[0].includes("平行四边")) shape = "parallelogram";
  }

  return {
    domain: "geometry",
    sceneType: "rotation-diagram",
    params: { shape, center: { x: 200, y: 160 }, angle, direction },
  };
}

function buildViewingVisual(question) {
  const prompt = question?.prompt || question?.question || "";
  const lengthMatch = prompt.match(/长[是为]?\s*(\d+)/);
  const widthMatch = prompt.match(/宽[是为]?\s*(\d+)/);
  const heightMatch = prompt.match(/高[是为]?\s*(\d+)/);
  const length = lengthMatch ? Number(lengthMatch[1]) : 5;
  const width = widthMatch ? Number(widthMatch[1]) : 4;
  const height = heightMatch ? Number(heightMatch[1]) : 3;

  const isThreeView = prompt.includes("三视图") || prompt.includes("三个方向");
  return {
    domain: "geometry",
    sceneType: isThreeView ? "cuboid-three-view" : "cuboid-three-view",
    params: { length, width, height },
  };
}

function buildLineChartVisual(question) {
  const prompt = question?.prompt || question?.question || "";
  const monthData = [...prompt.matchAll(/(\d)月[^\d]*(\d+(?:\.\d+)?)/g)];
  const data = monthData.length > 0
    ? monthData.map((m) => ({ x: `${m[1]}月`, y: Number(m[2]), label: `${m[1]}月` }))
    : [
        { x: "1月", y: 20, label: "1月" },
        { x: "2月", y: 25, label: "2月" },
        { x: "3月", y: 18, label: "3月" },
        { x: "4月", y: 30, label: "4月" },
      ];

  return {
    domain: "lineChart",
    sceneType: "line-chart-reading",
    params: {
      points: data,
      title: prompt.includes("销售") ? "月销售额(万元)" : prompt.includes("温度") ? "月平均气温(°C)" : "数据变化",
      yLabel: "",
      xLabel: "",
    },
  };
}

const QUESTION_VISUAL_RULES = [
  {
    match: (question) => question?.id?.startsWith("parallelogram-area-"),
    infer: buildParallelogramVisual,
  },
  {
    match: (question) => question?.id?.startsWith("set-concept-"),
    infer: buildSetVisual,
  },
  {
    match: (question) => question?.id?.startsWith("coordinate-position-"),
    infer: buildCoordinateVisual,
  },
  {
    match: (question) => question?.id?.startsWith("cuboid-cube-surface-area-"),
    infer: buildCuboidSurfaceVisual,
  },
  {
    match: (question) => question?.id?.startsWith("cuboid-cube-volume-"),
    infer: buildCuboidVolumeVisual,
  },
  {
    match: (question) => question?.id?.startsWith("probability-concept-") || question?.id?.startsWith("probability-expression-"),
    infer: buildProbabilityVisual,
  },
  {
    match: (question) => question?.id?.startsWith("rotation-"),
    infer: buildRotationVisual,
  },
  {
    match: (question) => question?.id?.startsWith("viewing-front-side-") || question?.id?.startsWith("viewing-three-view-"),
    infer: buildViewingVisual,
  },
  {
    match: (question) => question?.id?.startsWith("line-chart-"),
    infer: buildLineChartVisual,
  },
];

export function inferQuestionVisual(question) {
  for (const rule of QUESTION_VISUAL_RULES) {
    if (rule.match(question)) {
      return rule.infer(question);
    }
  }
  return null;
}
