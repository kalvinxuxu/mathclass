const LEGACY_TYPE_TO_DOMAIN = Object.freeze({
  venn: { domain: "set", sceneType: "venn-two-groups" },
  direction: { domain: "direction", sceneType: "direction-basic" },
  coordinate: { domain: "coordinate", sceneType: "coordinate-grid" },
  process: { domain: "process", sceneType: "process-basic" },
});

export function normalizeVisualConfig(visual = {}) {
  if (visual.domain && visual.sceneType) {
    return {
      annotations: {},
      steps: [],
      params: {},
      ...visual,
    };
  }

  const legacy = LEGACY_TYPE_TO_DOMAIN[visual.type];
  if (!legacy) {
    return null;
  }

  return {
    domain: legacy.domain,
    sceneType: legacy.sceneType,
    params: visual.data || {},
    annotations: {},
    steps: [],
  };
}

export function withVisualFrame(domain, markup) {
  return `<div class="lesson-visual" data-visual-domain="${domain}">${markup}</div>`;
}