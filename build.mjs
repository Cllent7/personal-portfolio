import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, "dist");
const site = JSON.parse(await readFile(join(root, "portfolio.json"), "utf8"));
const { profile: person, projects } = site;
const resumeDir = "output/pdf/黄涛-简历包";
const pdf = resumeDir + "/PDF/黄涛-01-Unity客户端.pdf";
const markdown = await readFile(join(root, resumeDir, "Markdown/01-Unity客户端.md"), "utf8");
const media = new Set();
const pages = new Map();
const labArt = "./assets/images/optimized/material-study.webp";
const identity = person.name + "｜" + person.position;
const download = `<a class="text-link" href="./resume.pdf" download="黄涛-Unity客户端开发工程师.pdf">下载简历 <span aria-hidden="true">↓</span></a>`;
const online = '<a class="text-link" href="./profile.html">在线简历 <span aria-hidden="true">→</span></a>';

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function asset(path) {
  if (!/^\.\/assets\/images\/optimized\/[a-z0-9-]+\.(?:webp|jpg|png)$/.test(path)) {
    throw new Error("Invalid image path: " + path);
  }
  media.add(path.slice(2));
  return path;
}

function external(url) {
  const link = new URL(url);
  if (link.protocol !== "https:" || link.username || link.password) throw new Error("Invalid URL: " + url);
  return esc(link.href);
}

function outLink(label, url, css = "text-link") {
  return `<a class="${css}" href="${external(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} <span aria-hidden="true">↗</span></a>`;
}

function img(path, alt, priority = false) {
  return `<img src="${asset(path)}" alt="${esc(alt)}" ${priority ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`;
}

function page(route, title, description, content, shareImage = site.shareImage) {
  const canonical = external(new URL(route, site.baseUrl));
  const nav = [["index.html#work", "作品"], ["technical-lab.html", "技术专题"], ["profile.html", "简历"], ["hire.html", "招聘速览"]];
  pages.set(route || "index.html", `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#0b0e14">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="zh_CN">
  <meta property="og:site_name" content="${esc(identity)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${external(new URL(asset(shareImage), site.baseUrl))}">
  <meta property="og:url" content="${canonical}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="canonical" href="${canonical}">
  <link rel="stylesheet" href="./styles.css">
  <script defer src="./script.js"></script>
</head>
<body>
  <a class="skip" href="#main">跳到主要内容</a>
  <header class="top">
    <div class="wrap">
      <a class="brand" href="./index.html" aria-label="Cllent 作品集首页">Cllent<span>.</span></a>
      <nav aria-label="主导航">
        ${nav.map(([url, label]) => `<a href="./${url}"${route === url ? ' aria-current="page"' : ""}>${label}</a>`).join("\n        ")}
        ${outLink("GitHub", site.github, "nav-github")}
      </nav>
    </div>
  </header>
  <main id="main" tabindex="-1">
    ${content}
  </main>
  <footer class="footer">
    <div class="wrap">
      <small>${esc(identity)}</small>
      <nav aria-label="页尾导航"><a href="./index.html#about">联系我</a>${outLink("GitHub", site.github, "github")}</nav>
    </div>
  </footer>
</body>
</html>
`.replace(/[ \t]+$/gm, ""));
}

function contacts() {
  return `<address class="contacts">
    <a href="tel:+86${esc(person.phone)}">${esc(person.phone)}</a>
    <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>
  </address>`;
}

function feature(project) {
  const portrait = project.id === "plane-rush";
  const url = "./" + project.id + ".html";
  return `<article class="feature">
    <a class="feature-art${portrait ? " feature-art--portrait" : ""}" href="${url}">
      ${portrait ? img(project.gallery[1], project.captions[1], true) : ""}
      ${img(project.art, project.captions[project.gallery.indexOf(project.art)], true)}
      <div class="feature-heading">
        <div class="feature-meta">${esc(project.category)}<span class="release">${esc(project.release)}</span></div>
        <h3>${esc(project.title)}</h3>
      </div>
    </a>
    <div class="feature-body">
      <p class="byline">${esc(project.role)} · ${esc(project.team.split(" · ").at(-1))}</p>
      <p>${esc(project.brief)}</p>
      <div class="actions">
        <a class="button" href="${url}">项目详情 →</a>
        ${outLink(...project.links[0])}
      </div>
    </div>
  </article>`;
}

function featured(hiring = false) {
  return `<div class="featured-grid">
    ${projects.slice(0, 2).map(feature).join("\n")}
    <article class="feature">
      <a class="feature-art material" href="./technical-lab.html#lighting">
        ${img(labArt, "三种不同表面反射效果的材质球示意图", true)}
        <div class="feature-heading">
          <div class="feature-meta">Unity URP · Lighting<span class="release">技术专题</span></div>
          <h3>${hiring ? "Unity 渲染与性能优化" : "棱镜 Unity Rendering 实践"}</h3>
        </div>
      </a>
      <div class="feature-body">
        <p class="byline">${hiring ? "棱镜 · 金山西山居" : "Unity 开发实习生 · 广州棱镜科技有限公司"}</p>
        <p>${hiring ? "在棱镜独立完成 URP 光照、材质与后期调优。在西山居独立定位粒子渲染瓶颈，调整纹理格式后 GPU 耗时降低约 2ms。" : "独立完成 URP 项目的 GI 烘焙、PBR 材质配置与 Post-Processing 调优，使用 ShaderGraph 制作场景与特效材质。"}</p>
        <div class="actions">
          <a class="button" href="./technical-lab.html#lighting">光照实践 →</a>
          <a class="text-link" href="./technical-lab.html#gpu">GPU 优化</a>
        </div>
      </div>
    </article>
  </div>`;
}

function projectCard(project) {
  return `<a class="project" href="./${project.id}.html">
    ${img(project.image, project.short || project.title + "项目画面")}
    <div><h3><span class="arrow" aria-hidden="true">→</span>${esc(project.short || project.title)}</h3>
    <p>${esc(project.brief)}</p></div>
  </a>`;
}

page("", identity + "｜" + person.focus, person.summary, `
  <section class="intro" aria-labelledby="intro-title">
    <div class="hero-art">${img(site.heroImage, "《万象回廊：元素》冰晶地牢入口", true)}</div>
    <div class="wrap intro-inner">
      <div class="intro-content">
        <h1 id="intro-title">${esc(person.name)}<span class="developer"> / Unity Developer</span></h1>
        <p class="position">${esc(person.position)}</p>
        <p class="specialties">${esc(person.focus)}</p>
        <p class="intro-copy">${esc(person.summary)}</p>
        <div class="actions hero-actions">
          <a class="button" href="#work">查看代表项目 ↓</a>
          ${online}
          ${download}
          <a class="text-link" href="#about">联系我</a>
        </div>
      </div>
      <a class="hero-credit" href="./element-knight.html">《万象回廊：元素》封面 ↗</a>
    </div>
  </section>
  <div class="wrap">
    <section class="work" id="work">
      <div class="section-title"><h2>代表项目</h2></div>
      ${featured()}
      <div class="project-grid extended">${projects.slice(2, 4).map(projectCard).join("\n")}</div>
    </section>
    <section class="more">
      <div class="section-title"><h2>其他项目</h2></div>
      <div class="project-grid">
        ${projects.slice(4).map(projectCard).join("\n")}
        <a class="project" href="${external(site.playableHub.link)}" target="_blank" rel="noopener noreferrer">
          ${img(site.playableHub.image, "项目构建合集封面")}
          <div><h3><span class="arrow" aria-hidden="true">↗</span>试玩构建合集</h3><p>查看可下载的项目版本与体验说明。</p></div>
        </a>
      </div>
    </section>
  </div>
  <section class="about" id="about">
    <div class="wrap">
      <div><h2>联系我</h2><p>${esc(person.name)} · ${esc(person.location)} · ${esc(person.position)}</p></div>
      <div>${contacts()}<div class="actions">${online}${download}${outLink("GitHub", site.github)}</div></div>
    </div>
  </section>`);

page("hire.html", "招聘速览 · " + identity, "黄涛的联系方式、简历 PDF、Steam 独立游戏、三平台小游戏与渲染优化案例。", `
  <div class="wrap hire">
    <header class="hire-head">
      <div>
        <p class="kicker">Unity Developer / ${esc(person.location)}</p>
        <h1>${esc(person.name)}<span>${esc(person.position)}</span></h1>
        <p class="specialties">Gameplay / Systems / Rendering</p>
      </div>
      <div>
        ${contacts()}
        <div class="actions">
          <a class="button" href="./profile.html#print">在线简历 / 打印</a>
          ${download}
          ${outLink("GitHub", site.github)}
        </div>
      </div>
    </header>
    <div class="section-title"><h2>代表项目</h2></div>
    ${featured(true)}
    <div class="actions case-end"><a class="text-link" href="./index.html#work">全部项目 →</a><a class="text-link" href="./technical-lab.html">技术专题 →</a></div>
  </div>`);

// Only the headings, lists, emphasis and links used in the resume are supported.
function inline(line) {
  return esc(line).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\(((?:https:\/\/|mailto:|tel:)[^)]*)\)/g, (_, label, url) => {
      const href = url.startsWith(site.baseUrl) ? "./" + (url.slice(site.baseUrl.length) || "index.html") : url;
      return `<a href="${href}">${label}</a>`;
    });
}

function resumeHtml() {
  const [header, ...sections] = markdown.replaceAll("\r", "").trim().split(/\n## /);
  const [title, focus, contact] = header.split("\n").filter(Boolean);
  if (title !== "# " + identity || ![person.location, person.phone, site.email, site.github, site.baseUrl].every(x => contact.includes(x))) {
    throw new Error("Check contact details and title in portfolio.json and the Unity resume.");
  }
  function blocks(lines) {
    const body = [];
    let bullets = [];
    function flush() {
      if (bullets.length) body.push("<ul>" + bullets.join("") + "</ul>");
      bullets = [];
    }
    for (const line of lines.filter(Boolean)) {
      if (line.startsWith("- ")) bullets.push(`<li>${inline(line.slice(2))}</li>`);
      else {
        flush();
        body.push(`<p>${inline(line)}</p>`);
      }
    }
    flush();
    return body.join("\n");
  }
  function section(raw) {
    const [intro, ...entries] = raw.split(/\n### /);
    const [heading, ...text] = intro.split("\n");
    const articles = entries.map(entry => {
      const [name, ...lines] = entry.split("\n");
      const [org, role, dates] = name.split("｜");
      return `<article>
        <header><h3>${esc(org)} <span>${esc(role)}</span></h3><span>${esc(dates)}</span></header>
        ${blocks(lines)}
      </article>`;
    });
    return `<section><h2>${esc(heading)}</h2>${blocks(text)}${articles.join("\n")}</section>`;
  }
  return `<div class="wrap resume">
    <div class="actions resume-tools" id="print">
      ${download}
      <button class="button" type="button" data-print hidden>打印 / 另存为 PDF</button>
    </div>
    <div class="sheet">
      <header>
        <h1>${esc(person.name)} <span>${esc(person.position)}</span></h1>
        <p>${inline(focus)}</p>
        <address>${inline(contact)}</address>
      </header>
      ${sections.map(section).join("\n")}
    </div>
  </div>`;
}
page("profile.html", "在线简历 · " + identity, "黄涛的教育背景、三段实习、独立团队项目、专业技能与奖项，支持下载和 A4 打印。", resumeHtml());

const lab = [
  {
    id: "profiling", name: "Unity Profiling", tags: "CPU / GPU / GC / Memory"
  },
  {
    id: "gpu", name: "GPU Optimization", tags: "DrawCall / Overdraw / Instancing / Texture",
    title: "粒子渲染中的纹理带宽开销",
    facts: [
      "在金山西山居参与《剑网3重制版》商业版本迭代时，排查粒子渲染的 GPU 耗时问题。",
      "独立使用 RenderDoc、PIX 及内部性能分析工具定位 GPU 瓶颈，分析粒子绘制中的纹理带宽开销。",
      "针对产生带宽开销的粒子纹理调整纹理格式。",
      "《剑网3重制版》项目环境。设备型号、画质参数和内部构建信息未公开。",
      "调整后 GPU 耗时降低约 2ms。没有公开调整前后的绝对耗时。",
      "这次优化针对特定粒子渲染场景，结果不能直接换算成整款游戏的帧率提升。"
    ]
  },
  {
    id: "lighting", name: "URP & Lighting", tags: "PBR / GI / Lightmap / Reflection Probe",
    title: "棱镜 Unity 虚拟仿真场景的光照与材质",
    facts: [
      "在广州棱镜科技有限公司负责 Unity 虚拟仿真客户端开发、场景交互与美术资源接入。",
      "从场景间接光照、物体表面材质和画面后期三个环节检查最终表现。",
      "独立完成 GI 光照烘焙、PBR 材质配置与 Post-Processing 调优，使用 ShaderGraph 制作并调整场景和特效材质。",
      "Unity URP 虚拟仿真项目。具体场景、设备与项目参数未公开。",
      "本次工作以场景表现为目标，没有可公开的性能对比数据。",
      "完成光照、材质和后期调优。页面上的材质球为示意图，实际项目画面与代码未公开。"
    ]
  },
  { id: "shader", name: "Shader", tags: "ShaderGraph / HLSL / 水体 / Fresnel" }
];
const labels = ["问题背景", "分析方法", "实现过程", "测试环境", "优化前后数据", "结论与限制"];
function labItem(item) {
  const details = item.facts
    ? `<h3>${esc(item.title)}</h3><dl>${item.facts.map((fact, i) =>
      `<div><dt>${labels[i]}</dt><dd>${esc(fact)}</dd></div>`).join("\n")}</dl>`
    : "<p class=\"pending\">持续建设</p>";
  return `<section id="${item.id}">
    <header><h2>${esc(item.name)}</h2><p>${esc(item.tags)}</p></header>
    <div>${details}</div>
  </section>`;
}
page("technical-lab.html", "技术专题 · " + identity, "Unity 性能分析、GPU 纹理带宽优化、URP 光照与 Shader 实践记录。", `
  <div class="wrap lab">
    <header class="lab-intro">
      <div>
        <p class="kicker">Technical Lab</p>
        <h1>技术专题</h1>
        <p>记录 Unity 客户端开发中的性能分析、渲染实践与测试条件。</p>
      </div>
      <figure>${img(labArt, "不同材质的光照与反射示意图", true)}<figcaption>材质球示意图</figcaption></figure>
    </header>
    <nav aria-label="专题分类">${lab.map(item => `<a href="#${item.id}">${esc(item.name)}</a>`).join("")}</nav>
    ${lab.map(labItem).join("\n")}
  </div>`, labArt);

function casePage(p) {
  const portrait = ["plane-rush", "buran"].includes(p.id);
  const poster = p.art || p.image;
  const gallery = p.gallery.map((shot, i) => {
    const alt = p.captions?.[i] ?? (p.title + "实机截图 " + (i + 1));
    return `<a href="${asset(shot)}">${img(shot, alt)}${p.captions ? `<span>${esc(alt)}</span>` : ""}</a>`;
  });
  const video = p.video ? `<div class="clip">
    <a class="clip-trigger" href="${external(p.video)}" data-poster="${asset(poster)}" data-codec="${p.codec || "H.264"}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">▶</span> 播放实机视频</a>
  </div>` : "";
  const facts = p.team ? [["团队规模", p.team], ["开发周期", p.period], ["个人角色", p.role]] : [];
  facts.push(["技术栈", p.stack]);
  const screens = portrait ? p.gallery.slice(0, 3) : [poster];
  const links = p.links.map(([label, url], i) => outLink(label, url, i ? "text-link" : "button")).join("\n");
  return `<article class="wrap case">
    <nav class="crumb" aria-label="面包屑"><a class="text-link" href="./index.html#work">← 返回作品集</a></nav>
    <header class="case-heading">
      <div>
        <div class="feature-meta">${esc(p.category)}<span class="release">${esc(p.release)}</span></div>
        <h1${p.short ? ' class="long-title"' : ""}>${esc(p.title)}</h1>
        <p class="sub">${esc(p.intro)}</p>
      </div>
      <div class="actions">${links || '<a class="button" href="#gallery">查看项目截图 ↓</a>'}</div>
    </header>
    <dl class="case-facts">${facts.map(([key, value]) =>
      `<div><dt>${key}</dt><dd>${esc(value)}</dd></div>`).join("\n")}</dl>
    <section class="result">
      <h2>项目最终效果</h2>
      <figure class="case-media${portrait ? " case-media--portrait" : ""}">
        ${screens.map((shot, i) => img(shot, p.captions?.[p.gallery.indexOf(shot)] || p.title + "项目画面", !i)).join("\n")}
        ${p.result ? `<figcaption>${esc(p.result)}</figcaption>` : ""}
      </figure>
      ${video}
    </section>
    <div class="case-content">
      <section><h2>个人负责模块</h2><p>${esc(p.responsibility)}</p></section>
      <section><h2>核心系统实现</h2><ul class="decisions">
        ${p.systems.map(([name, description]) => `<li><h3>${esc(name)}</h3><p>${esc(description)}</p></li>`).join("\n")}
      </ul></section>
      ${p.challenge ? `<section><h2>技术难点与解决方案</h2><p>${esc(p.challenge)}</p></section>` : ""}
      <section><h2>项目成果与发布平台</h2><p>${esc(p.published)}</p>
        ${links ? `<div class="actions">${links}</div>` : ""}
      </section>
    </div>
    <section class="gallery" id="gallery">
      <h2>项目截图</h2>
      <div class="gallery-grid">${gallery.join("\n")}</div>
      <dialog class="gallery-dialog" aria-label="大图预览">
        <form method="dialog"><button type="submit">关闭大图</button></form>
      </dialog>
    </section>
    <div class="actions case-end"><a class="text-link" href="./index.html#work">← 返回全部作品</a>${online}</div>
  </article>`;
}

for (const project of projects) {
  if (!/^[a-z0-9-]+$/.test(project.id)) throw new Error("Invalid project ID");
  page(project.id + ".html", project.title + " · " + identity, project.intro, casePage(project), project.image);
}

const files = ["styles.css", "script.js", ...media];
for (const name of [...files, pdf]) await readFile(join(root, name));
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const name of files) {
  await mkdir(dirname(join(dist, name)), { recursive: true });
  await copyFile(join(root, name), join(dist, name));
}
await copyFile(join(root, pdf), join(dist, "resume.pdf"));
for (const [name, html] of pages) {
  await writeFile(join(root, name), html.replaceAll("./resume.pdf", "./" + pdf));
  await writeFile(join(dist, name), html);
}
const manifest = [...pages.keys(), ...files, "resume.pdf"].sort().join("\n") + "\n";
await writeFile(join(root, "release-files.txt"), manifest);
console.log("Built " + pages.size + " pages, " + media.size + " images and the PDF into dist/.");
