const INTERACTION_TEMPLATE_LIST = [
  ["number-line", "数轴"],
  ["fraction-bar", "分数条"],
  ["area-split", "面积拆分"],
  ["problem-map", "应用题关系图"],
  ["general-board", "通用理解板"],
  ["connection", "连线"],
  ["drag-drop", "拖拽排序"],
  ["sorting", "排序"],
];

export const INTERACTION_TEMPLATES = Object.freeze(
  Object.fromEntries(
    INTERACTION_TEMPLATE_LIST.map(([key, label]) => [
      key,
      Object.freeze({ key, label }),
    ]),
  ),
);

const DEFAULT_TEMPLATE_OPTIONS = INTERACTION_TEMPLATE_LIST.map(([key]) => key);
const DEFAULT_TEMPLATE_KEY = "general-board";

function isKnownTemplateKey(templateKey) {
  return Object.hasOwn(INTERACTION_TEMPLATES, templateKey);
}

function normalizeTemplateOptions(templateOptions, templateKey) {
  const baseOptions = Array.isArray(templateOptions) && templateOptions.length > 0
    ? templateOptions
    : [templateKey];

  const normalizedOptions = [];

  for (const option of [...baseOptions, DEFAULT_TEMPLATE_KEY]) {
    if (!isKnownTemplateKey(option) || normalizedOptions.includes(option)) {
      continue;
    }

    normalizedOptions.push(option);
  }

  return normalizedOptions.length > 0 ? normalizedOptions : DEFAULT_TEMPLATE_OPTIONS;
}

export function createInteractionConfig(config = {}) {
  const templateKey = isKnownTemplateKey(config.templateKey)
    ? config.templateKey
    : isKnownTemplateKey(config.kind)
      ? config.kind
      : DEFAULT_TEMPLATE_KEY;

  return {
    ...config,
    templateKey,
    teacherOverrideAllowed: config.teacherOverrideAllowed !== false,
    templateOptions: normalizeTemplateOptions(config.templateOptions, templateKey),
  };
}

export function resolveInteractionTemplate(lesson, overrideTemplateKey = "") {
  const interaction = lesson?.interaction ?? {};
  const defaultTemplateKey = isKnownTemplateKey(interaction.templateKey)
    ? interaction.templateKey
    : isKnownTemplateKey(interaction.kind)
      ? interaction.kind
      : DEFAULT_TEMPLATE_KEY;
  const templateOptions = normalizeTemplateOptions(
    interaction.templateOptions,
    defaultTemplateKey,
  );
  const teacherOverrideAllowed = interaction.teacherOverrideAllowed !== false;
  const requestedTemplateKey =
    teacherOverrideAllowed && isKnownTemplateKey(overrideTemplateKey)
      ? overrideTemplateKey
      : defaultTemplateKey;
  const templateKey = templateOptions.includes(requestedTemplateKey)
    ? requestedTemplateKey
    : templateOptions[0] ?? DEFAULT_TEMPLATE_KEY;

  return {
    interaction,
    templateKey,
    template: INTERACTION_TEMPLATES[templateKey] ?? INTERACTION_TEMPLATES[DEFAULT_TEMPLATE_KEY],
    templateOptions,
    teacherOverrideAllowed,
  };
}

export function getInteractionTemplateLabel(templateKey) {
  return INTERACTION_TEMPLATES[templateKey]?.label ?? INTERACTION_TEMPLATES[DEFAULT_TEMPLATE_KEY].label;
}
