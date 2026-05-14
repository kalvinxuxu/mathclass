const hero = {
  eyebrow: "Project Showcase",
  title: "一个正在持续打磨的 AI 数学课堂产品原型",
  subtitle: "支持讲解、互动练习与学习进度跟踪的数学课堂原型",
  primaryCtaLabel: "查看产品演示",
  secondaryCtaLabel: "了解当前进展",
};

const sections = [
  {
    id: "hero",
    title: hero.title,
  },
  {
    id: "prototype-proof",
    title: "产品原型证明",
    summary: "当前原型已支持课程讲解、互动练习、答题反馈与学习进度记录。",
  },
  {
    id: "current-progress",
    title: "当前进展",
    bullets: [
      "当前内容以五年级上册为起点",
      "已形成讲解、练习、反馈、进度记录的基础学习流程",
      "内容覆盖、课堂体验和交互细节仍在持续完善",
    ],
  },
  {
    id: "expansion-path",
    title: "扩展路径",
    bullets: [
      "逐步扩展更多年级与知识点",
      "复用已有课程组织方式继续扩课",
      "持续增强讲解、互动、练习与反馈能力",
    ],
  },
];

export function getLandingPrimaryCtaHref() {
  return "?view=classroom";
}

export function getLandingSecondaryCtaHref() {
  return "#current-progress";
}

export function getLandingViewFromSearch(search) {
  const params = new URLSearchParams(search);
  return params.get("view") === "classroom" ? "classroom" : "project";
}

export function getPageMetadata(view) {
  if (view === "classroom") {
    return {
      title: "小学数学 AI 课堂",
      description: "面向小学数学学习场景的可运行课堂原型。",
    };
  }

  return {
    title: "AI 数学课堂产品原型",
    description: "一个正在持续打磨的 AI 数学课堂产品原型，支持讲解、互动练习与学习进度跟踪。",
  };
}

export function getLandingPageContent() {
  return {
    hero: { ...hero },
    sections: sections.map((s) => ({ ...s })),
  };
}

export function renderLandingSections() {
  const content = getLandingPageContent();

  return `
    <section class="project-hero">
      <p class="project-hero__eyebrow">${content.hero.eyebrow}</p>
      <h1>${content.hero.title}</h1>
      <p class="project-hero__subtitle">${content.hero.subtitle}</p>
      <div class="project-hero__actions">
        <a class="primary-button" href="${getLandingPrimaryCtaHref()}">${content.hero.primaryCtaLabel}</a>
        <a class="secondary-button" href="${getLandingSecondaryCtaHref()}">${content.hero.secondaryCtaLabel}</a>
      </div>
    </section>
    <section class="project-section" id="prototype-proof">
      <h2>产品原型证明</h2>
      <p>当前原型已支持课程讲解、互动练习、答题反馈与学习进度记录。</p>
      <div class="project-proof-grid">
        <article class="project-proof-card">课堂讲解流程</article>
        <article class="project-proof-card">互动练习界面</article>
        <article class="project-proof-card">学习进度记录</article>
      </div>
    </section>
    <section class="project-section" id="current-progress">
      <h2>当前进展</h2>
      <ul>
        ${content.sections
          .find((section) => section.id === "current-progress")
          .bullets.map((item) => `<li>${item}</li>`)
          .join("")}
      </ul>
    </section>
    <section class="project-section" id="expansion-path">
      <h2>扩展路径</h2>
      <ul>
        ${content.sections
          .find((section) => section.id === "expansion-path")
          .bullets.map((item) => `<li>${item}</li>`)
          .join("")}
      </ul>
    </section>
  `;
}