/**
 * Process/flow diagram visual engine
 * Supports: process-basic (步骤流程图)
 *
 * params: { steps: [{ label, description }] }
 */

export function renderProcessVisual(visual, options = {}) {
  const { steps = [] } = visual.params || visual.data || {};
  if (!steps.length) return "";

  const stepElements = steps.map((step, i) => `
    <div class="process-step" style="display: flex; align-items: center; gap: 12px; margin-bottom: 16px;">
      <div class="process-step__number" style="width: 32px; height: 32px; border-radius: 50%; background: #FF8C5A; color: white; display: grid; place-items: center; font-weight: bold;">${i + 1}</div>
      <div class="process-step__content">
        <div class="process-step__label" style="font-weight: 600; color: #212121;">${step.label}</div>
        <div class="process-step__desc" style="font-size: 0.9rem; color: #757575;">${step.description}</div>
      </div>
    </div>
  `).join("<div style='margin-left: 16px; border-left: 2px solid #E0E0E0; height: 20px;'></div>");

  return `<div class="process-diagram" style="padding: 16px;">${stepElements}</div>`;
}