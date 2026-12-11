# 千里江山图 3D Agent Skill (`qianli-jiangshan-3d`)

用 **TypeScript + Three.js + GLSL 着色器** 在浏览器中实时生成可穿行的北宋青绿山水三维世界（《千里江山图》风格）。

这是一个完整的 **AI Agent Skill**（兼容 **Codex / Claude Code / Cursor / Antigravity**），不仅包含标准 `SKILL.md` 与三份核心技术参考卡，还自带**一键脚手架脚本 `scripts/scaffold.mjs` 与完整可编译运行的 Vite + TypeScript + Three.js 工程模板**。

![千里江山图 3D 实时渲染预览](assets/preview.jpg)

## 核心特性

- **L1 · 噪声山河 + 宋画青绿海拔着色器（GLSL Shader）**：FBM 多倍频山脊高度场雕刻 S 型河谷，Fragment Shader 按海拔与坡度分层涂色——山脚 **赭石 `#BE9258`**、山腰 **石绿 `#48906C`**、山顶 **石青 `#27769D`**，叠加纵向披麻皴肌理与北宋 **绢本米黄雾气 `#DDD0B0`**。
- **L2 · InstancedMesh 批量造景 + 参数化地标**：单批次 GPU 实例化种出数百棵中式古松，自动对齐地形高度摆放临水石台村舍、跨江带八角亭木拱桥与随波摇曳的乌篷小船。
- **L3 · 3D 样条曲线穿桥巡航 + 实时调参面板**：沿河谷中心线构建五段 `CatmullRomCurve3` 飞行曲线，支持一键切换「自动巡航 / 自由漫游（OrbitControls）」以及实时调节山体海拔、石青浓度、绢本雾气和巡航速度。

## 安装为 AI Agent Skill

### 方式 1：使用 `npx skills` 一键安装（推荐）

```bash
npx skills add jumpersun/qianli-jiangshan-3d
```

### 方式 2：手动克隆到 Skill 目录

```bash
# Codex
git clone https://github.com/jumpersun/qianli-jiangshan-3d.git ~/.codex/skills/qianli-jiangshan-3d

# Claude Code
git clone https://github.com/jumpersun/qianli-jiangshan-3d.git ~/.claude/skills/qianli-jiangshan-3d
```

## 调用示例

安装后，在 Codex / Claude Code / Cursor 中直接这样说：

> 用 `$qianli-jiangshan-3d` 帮我生成一个可交互的《千里江山图》3D 青绿山水网页，支持穿过带亭木拱桥、自动巡航和自由漫游，并启动本地预览。

你也可以要求定制季节或意境：

> 用 `$qianli-jiangshan-3d` 把配色改成秋山红叶/雪景寒林/月夜水墨版本，并在江面多加几艘乌篷船和灯笼。

## 不通过 AI 直接本地试跑

```bash
git clone https://github.com/jumpersun/qianli-jiangshan-3d.git
cd qianli-jiangshan-3d
node scripts/scaffold.mjs ./my-scroll-demo
cd my-scroll-demo
npm install
npm run dev
```

## 目录结构

```text
qianli-jiangshan-3d/
├── SKILL.md                           # Agent Skill 主指令与验收规范
├── scripts/scaffold.mjs               # 一键生成可运行项目脚手架
├── references/
│   ├── palette-and-shaders.md         # 宋代矿物颜料色值、山体/水波 Shader 与季节配色预设
│   ├── procedural-world.md            # FBM 地形公式、InstancedMesh 古松与建筑地标规格
│   └── camera-and-ui.md               # 2D→3D 入画过渡、样条运镜与宋风 HUD 面板规范
├── templates/starter/                 # 完整可运行的 Vite + TypeScript + Three.js 模板
└── assets/preview.jpg                 # 模板实机 WebGL 渲染截图
```

## License

MIT
