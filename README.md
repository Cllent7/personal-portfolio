# 黄涛｜Unity 客户端开发工程师

Gameplay · Systems · Rendering

[线上作品集](https://portfolio.cllent.cn/) · [在线简历](./profile.html) · [招聘速览](./hire.html) · [技术专题](./technical-lab.html) · [一页 A4 简历](./output/pdf/黄涛-简历包/PDF/黄涛-01-Unity客户端.pdf)

## 编辑和预览

站点使用原生 HTML、CSS 和 JavaScript。Node.js 只参与生成与预览。使用 Git Bash，在仓库根目录运行以下命令。

```bash
node build.mjs
node preview.mjs
```

浏览器打开 [本地首页](http://127.0.0.1:4173/) 或 [招聘速览](http://127.0.0.1:4173/hire.html)。预览服务器只监听本机，默认端口为 4173。使用 `PORT=8094 node preview.mjs` 可更换端口。

| 更新内容 | 修改位置 |
| --- | --- |
| 个人信息、项目、截图、发布渠道 | [portfolio.json](./portfolio.json)，前两个项目是首页和招聘页的主卡片，随后两个在首页渲染专题之后展示 |
| 首页、导航、案例和技术专题模板 | [build.mjs](./build.mjs)，技术专题的 `lab` 数组按背景、方法、实现、环境、数据、限制记录案例 |
| 在线简历与下载版正文 | [Unity 客户端 Markdown](./output/pdf/黄涛-简历包/Markdown/01-Unity客户端.md) |
| 样式、A4 打印、媒体交互 | [styles.css](./styles.css)、[script.js](./script.js)、[媒体说明](./MEDIA_GUIDE.md) |

根目录 HTML 和发布清单均由构建生成。根目录 HTML 引用仓库内的 PDF，便于直接查看或兼容旧 Pages 路径。生产站使用 `dist/`，下载地址为 `/resume.pdf`。每次生成会重建 `dist/`，请将源文件放在该目录外。

## 更新 Unity 简历

编辑 Markdown，保留一级标题、方向、联系信息与二三级标题的格式。三级标题使用全角竖线分隔单位或项目、职责与时间。正文支持列表、加粗与 Markdown 链接。改动姓名、电话等基本信息时同步更新 `portfolio.json`，构建会检查两处内容。

```bash
# 首次制作 PDF 时安装 ReportLab
python -m pip install reportlab
python output/pdf/黄涛-简历包/make_pdfs.py --unity-only
node build.mjs
pdfinfo dist/resume.pdf
```

生成器默认使用 Windows 微软雅黑，亦可用 `--regular` 和 `--bold` 指定中文字体。仅更新 01 版可保留 02–04 的历史投递版本。01 版若超过一页，脚本会停止并保留之前的 PDF。请同时检查下载文件和浏览器「打印 / 另存为 PDF」的 A4 预览、文字与链接。

## 发布与回滚

2026-12-15 审计时，主域名由 Nginx 托管。线上十个 HTML、CSS、JS 与 11 月底的静态发布包逐一匹配。GitHub 的 `main` 当时仍是旧单页应用。推送审核分支不会切换生产站点。

1. 确认合并及发布版本后重新生成 `dist/`，按 [发布清单](./release-files.txt) 核对文件。只打包 `dist/` 内的内容，避免把源素材、历史简历、工作目录或配置带上服务器。
2. 将包解压到新的 `/srv/portfolio/releases/<版本>/`。核对文件与校验和，保留上一版。沿用现有 Nginx 文档根目录 `/srv/portfolio/current`，将该软链接原子切换到新版本。
3. 复测首页、旧项目直链、招聘页、技术专题、PDF 下载、OSS 视频与 404。确认发布后，招聘二维码目标为 `https://portfolio.cllent.cn/hire.html`。
4. 如验收失败，将 `current` 指回上一版目录并复测。发布静态文件无需修改主站、看板、DNS 或游戏上报服务。

## 回归检查

在预览服务运行期间，可在另一 Git Bash 终端运行以下命令。浏览器检查使用可选的 Playwright，生产发布无需安装。已安装 Chromium 时可省略 `BROWSER_CHANNEL`。

```bash
BROWSER_CHANNEL=msedge node tests/portfolio.cjs
```

脚本检查 320、390、768、1024、1440 像素宽度下的页面、锚点、图片解码、SEO、窄屏布局、图库、下载、打印按钮和控制台。外部站点、视频实际解码与打印后的页数另外核验。
