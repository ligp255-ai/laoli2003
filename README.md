# 李贵平 · 设计作品集 2026

面向 HR 快速浏览的单页作品集。包含景观、室内、视觉、包装、文创、AIGC、手绘与模型共 38 个项目（含 2 段影像），支持按方向筛选、全屏查看项目详情，并适配手机与平板。

## 打开方式

最简单的方式是双击 `index.html`，用 Chrome、Edge 或 Safari 打开。

也可以在本目录启动一个本地服务器：

```powershell
python -m http.server 4173
```

然后访问 `http://127.0.0.1:4173/`。

## 页面结构

- 首屏：左侧个人介绍 + 巨型字标，右侧灰调雕塑、橙色轨道与星芒；雕塑后方叠加暖色 shader 光场，移入雕像时会生成不规则裂纹与少量石片飞散
- 顶栏：滚动进度条，滚动时自动高亮当前栏目
- 精选作品：5 个重点项目，横向五列排布，点击进入详情
- 作品悬停：图片叠加轻量印刷网点 shader，保留原图颜色，只增加纸张印刷质感
- 设计领域：全宽细线分栏（景观 / 室内 / 视觉 / 包装 / 文创 / AIGC / 手绘 / 模型），点选任一领域可筛选下方全部作品
- 代表项目：兰州九洲疗愈公园，含图片与项目信息
- 全部作品：38 个项目的索引，可按方向筛选，筛选时网格平滑归位
- 关于：个人简介、技能、教育与在校经历
- 联系：邮箱、电话、所在地与简历下载
- 页脚：字标、导航与版权信息
- 深色模式：右上角月亮 / 太阳按钮切换，带圆形扩散动画，并记住上次选择

项目详情通过地址栏 hash 打开，例如 `index.html#/work/campus-corner`，可以直接把某个项目的链接发给 HR。

项目详情支持左右按钮或键盘 ← → 切换项目。点击任意作品图可全屏查看，键盘 ← → 换图，Esc 关闭；触屏可直接双指缩放。影像类作品在详情页内嵌播放，封面同时作为列表缩略图。所有动效均遵循系统的“减少动态效果”设置。

## 常改文件

| 想改什么 | 改哪里 |
| --- | --- |
| 姓名、简介、邮箱、电话、求职方向、技能、教育经历 | `data/profile.js` |
| 作品标题、文案、图片顺序、分类、精选 | `data/works.js` |
| 首屏雕塑图 | 替换 `assets/img/hero-statue.png`（透明底 PNG，建议 1536×864） |
| 简历 PDF | 替换 `assets/li-guiping-resume.pdf` |
| 页面配色、字号、间距 | `assets/css/style.css` 顶部的 `:root` 变量 |
| 深色模式配色 | `assets/css/style.css` 的 `html[data-theme="dark"]` 变量 |
| 首屏 shader 的颜色、速度和强度 | `assets/js/app.js` 的 `initHeroShader()` |
| 雕像碎裂的位移和冲击强度 | `assets/js/app.js` 的 `initDavidShatter()` |
| 作品悬停网点强度 | `assets/css/style.css` 的 `.paper-dither-layer` 透明度 |
| 字体文件 | `assets/fonts/`，改完运行 `python scripts/build_font.py` |

`data/profile.js` 修改后刷新页面即可生效，不需要重新构建。

## 新增作品

最短流程：

```powershell
python scripts/prepare_work.py --slug my-project --src "D:\图片\我的项目"
```

脚本会把图片整理成 `assets/img/works/my-project/01.jpg`、`01-thumb.jpg`，并在根目录生成 `新增作品条目.txt`。把文件里的条目粘进 `data/works.js`，改好标题和说明即可。

完整步骤、字段解释和图片规格见 [新增作品说明.md](新增作品说明.md)。

## 目录

```text
index.html                  页面结构
assets/css/style.css        视觉样式与响应式规则
assets/css/fonts.css        内嵌字体（自动生成，不要手改）
assets/js/app.js            渲染、筛选、项目详情、动效
assets/js/vendor/           GSAP 与 ScrollTrigger（本地文件）
assets/js/vendor/paper-shaders.js  Paper Shaders 的本地精简版（首屏光场与作品网点）
assets/fonts/               字体源文件（子集 woff2 与可变字体）
assets/img/works/           38 个项目的网页图片
assets/img/hero-statue.png  首屏雕塑图（透明底）
assets/li-guiping-resume.pdf 简历
data/profile.js             个人资料
data/works.js               作品数据、画廊选图
scripts/prepare_work.py     新作品图片整理工具
scripts/build_images.py     早期目录结构的图片重建脚本（新增作品请用 prepare_work.py）
scripts/build_font.py       重新生成中文子集字体
```

## 重新生成字体

页面使用本地中文子集字体，字体以 base64 内嵌在 `assets/css/fonts.css`，所以直接双击 `index.html` 也能正常显示，不受 `file://` 的字体跨域限制。

新增了较多生僻字后，如果发现个别字变成系统字体，可以运行：

```powershell
python scripts/build_font.py
```

它会重新生成 `assets/fonts/NotoSansSC-subset.woff2`，并自动重写 `assets/css/fonts.css`。需要安装 Python 与 `fonttools`。不运行也能正常浏览，只是新增的字可能回退到系统字体。

## 说明

- 页面不依赖任何外部 CDN，断网也能完整打开。
- Shader 使用本地 WebGL2，不会请求外部资源；浏览器不支持 WebGL2 时自动退回普通图片和 CSS hover。
- 直接双击 `index.html` 时，首屏 shader 仍可用；作品图悬停网点只在本地服务器或 GitHub Pages 下启用，因为 `file://` 不允许把本地图片上传为 WebGL 纹理。
- 浅色为默认外观，深色模式会记住在浏览器里选择过的主题。
- 图片已压缩为网页尺寸，原始大图仍保留在根目录的素材文件夹里。
- `scripts/build_images.py` 会清空并重建 `assets/img/works/`，只用于从原始素材重建现有作品，新增作品请用 `prepare_work.py`。
- 首屏光场与作品网点基于 Paper Shaders（Apache-2.0）精简改造，许可与来源说明见 `assets/js/vendor/paper-shaders-LICENSE.txt` 和 `assets/js/vendor/paper-shaders-NOTICE.txt`。

## 部署到 GitHub Pages

将仓库推送到 `main` 分支后，GitHub Actions 会自动发布此静态网站；也可以在 Actions 页面手动运行 `Deploy portfolio to GitHub Pages`。

首次部署前，在仓库的 **Settings → Pages → Build and deployment** 中将 **Source** 设为 **GitHub Actions**。部署完成后，页面地址会显示在该工作流的部署环境中；项目仓库通常使用 `https://<用户名>.github.io/<仓库名>/`。
