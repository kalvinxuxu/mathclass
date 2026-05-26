export const MATH_INTERACTIVE_SPEC_VERSION = "1.0.0" as const;

export type MathConcept =
  | "rectangle_area_counting"
  | "rectangle_area_formula"
  | "square_area_formula"
  | "circle_area_derivation"
  | "fraction_partition";

export type MathVariableKind = "integer" | "number";

export type MathVariableControl =
  | "slider"
  | "stepper"
  | "input"
  | "toggle"
  | "preset-buttons";

export type MathTemplateKey = "area-split" | "fraction-bar" | "general-board";

export type MathRepresentation =
  | "grid"
  | "rectangle"
  | "fraction-bar"
  | "sectors"
  | "rearrangement";

export type MathTeacherActionType =
  | "speech"
  | "highlight"
  | "setState"
  | "annotation";

export interface MathVariable {
  name: string;
  label: string;
  kind: MathVariableKind;
  min: number;
  max: number;
  step?: number;
  default: number;
  unit?: string;
  control?: MathVariableControl;
}

export interface MathPreset {
  name: string;
  values: Record<string, number>;
}

export interface MathTeacherAction {
  id: string;
  type: MathTeacherActionType;
  label?: string;
  target?: string;
  content?: string;
  state?: Record<string, number | string | boolean>;
}

export interface MathSceneModel {
  representation: MathRepresentation;
  formulas: string[];
  invariants: string[];
  derivedValues?: string[];
}

export interface MathRenderHints {
  templateKey: MathTemplateKey;
  sceneType:
    | "rectangle-grid"
    | "rectangle-area-formula"
    | "square-area-formula"
    | "circle-area-rearrangement"
    | "fraction-bar-partition";
}

export interface MathInteractiveSpec {
  type: "math";
  version: typeof MATH_INTERACTIVE_SPEC_VERSION;
  gradeBand: "primary-5";
  concept: MathConcept;
  title: string;
  description: string;
  variables: MathVariable[];
  presets?: MathPreset[];
  model: MathSceneModel;
  renderHints: MathRenderHints;
  teacherActions?: MathTeacherAction[];
  successCriteria?: string[];
}

export interface MathInteractiveSpecManifest {
  kind: "math-interactive-spec";
  spec: MathInteractiveSpec;
}

export const MINIMAL_MATH_INTERACTIVE_SPEC_EXAMPLES = Object.freeze({
  rectangleAreaFormula: {
    kind: "math-interactive-spec",
    spec: {
      type: "math",
      version: MATH_INTERACTIVE_SPEC_VERSION,
      gradeBand: "primary-5",
      concept: "rectangle_area_formula",
      title: "长方形面积公式",
      description: "通过改变长和宽，观察面积与长乘宽的对应关系。",
      variables: [
        {
          name: "length",
          label: "长",
          kind: "integer",
          min: 1,
          max: 12,
          step: 1,
          default: 6,
          unit: "格",
          control: "slider",
        },
        {
          name: "width",
          label: "宽",
          kind: "integer",
          min: 1,
          max: 12,
          step: 1,
          default: 4,
          unit: "格",
          control: "slider",
        },
      ],
      presets: [
        { name: "正方形", values: { length: 5, width: 5 } },
        { name: "细长形", values: { length: 9, width: 2 } },
      ],
      model: {
        representation: "grid",
        formulas: ["area = length * width"],
        invariants: ["unitCellArea = 1", "area equals covered cell count"],
        derivedValues: ["area"],
      },
      renderHints: {
        templateKey: "area-split",
        sceneType: "rectangle-area-formula",
      },
      teacherActions: [
        {
          id: "intro",
          type: "speech",
          content: "先数一数一共有多少个小方格，再看看能不能直接用长和宽算出来。",
        },
        {
          id: "highlight-width",
          type: "highlight",
          target: "width",
          label: "强调宽",
        },
        {
          id: "show-example",
          type: "setState",
          state: { length: 8, width: 3 },
        },
      ],
      successCriteria: [
        "学生能说出面积等于长乘宽。",
        "学生改变长或宽后，能预测面积如何变化。",
      ],
    },
  },
  circleAreaDerivation: {
    kind: "math-interactive-spec",
    spec: {
      type: "math",
      version: MATH_INTERACTIVE_SPEC_VERSION,
      gradeBand: "primary-5",
      concept: "circle_area_derivation",
      title: "圆面积推导",
      description: "把圆平均分成若干扇形并重排，观察它逐渐接近长方形。",
      variables: [
        {
          name: "radius",
          label: "半径",
          kind: "number",
          min: 1,
          max: 10,
          step: 0.5,
          default: 4,
          unit: "厘米",
          control: "slider",
        },
        {
          name: "sectorCount",
          label: "扇形份数",
          kind: "integer",
          min: 4,
          max: 64,
          step: 2,
          default: 16,
          control: "stepper",
        },
      ],
      presets: [
        { name: "粗分", values: { radius: 4, sectorCount: 8 } },
        { name: "细分", values: { radius: 4, sectorCount: 32 } },
      ],
      model: {
        representation: "rearrangement",
        formulas: ["circleArea = pi * radius * radius"],
        invariants: [
          "rearrangedArea equals originalCircleArea",
          "more sectors makes the rearranged outline closer to a rectangle",
        ],
        derivedValues: [
          "approxBase = pi * radius",
          "approxHeight = radius",
          "circleArea",
        ],
      },
      renderHints: {
        templateKey: "general-board",
        sceneType: "circle-area-rearrangement",
      },
      teacherActions: [
        {
          id: "describe-rearrangement",
          type: "speech",
          content: "把扇形一正一反重新排一排，看看像不像一个长方形。",
        },
        {
          id: "annotate-base",
          type: "annotation",
          target: "approxBase",
          content: "底近似等于圆周长的一半",
        },
        {
          id: "increase-sectors",
          type: "setState",
          state: { sectorCount: 32 },
        },
      ],
      successCriteria: [
        "学生能解释重排后面积没有改变。",
        "学生能说出底近似是 πr，高近似是 r。",
        "学生能推出圆面积公式 πr^2。",
      ],
    },
  },
} satisfies Record<string, MathInteractiveSpecManifest>);
