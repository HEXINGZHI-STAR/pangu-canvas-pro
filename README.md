# 盘古画布 Pro

> 像拼乐高一样写小说 —— 像素风可视化小说创作画布

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react" />
  <img src="https://img.shields.io/badge/React%20Flow-Node%20Canvas-orange" />
  <img src="https://img.shields.io/badge/FastAPI-Python%20Backend-009688?logo=fastapi" />
  <img src="https://img.shields.io/badge/Trae%20AI%20大赛-01%20生活娱乐-success" />
</p>

<p align="center">
  <strong>像素风 · 节点化 · AI 驱动的小说创作工作台</strong>
</p>

盘古画布 Pro 是一款面向网络小说作者的可视化创作工具。它将小说拆解为「角色、场景、剧情、章节」等可拖拽节点，通过连线构建故事脉络，并可调用 AI Agent 自动生成角色小传、场景描写、章节正文。

<!-- 替换为项目截图/GIF -->
<!-- ![盘古画布 Pro 截图](./docs/screenshots/canvas.png) -->

## 核心亮点

- 🎮 **像拼乐高一样写小说**：拖拽节点、连接关系，故事结构一目了然
- ✨ **像素风交互**：创建节点带粒子特效，连线带流动粒子，创作过程像玩游戏
- 🤖 **AI Agent 工作流**：节点连线后自动执行，按拓扑顺序生成角色/场景/章节内容
- 📚 **参考库导入**：从小说参考库加载《大奉打更人》等经典作品作为创作蓝本
- 📁 **项目管理**：多项目切换、保存、重命名，支持长篇连载
- 🔒 **演示模式**：公开展示时开启 `DEMO_MODE`，无需 API Key 即可体验完整流程

## 技术栈

- **前端**：React 18 + Vite + React Flow + Tailwind CSS
- **后端**：FastAPI + httpx
- **AI**：任意 OpenAI 兼容接口（硅基流动 / DeepSeek / OpenAI 等）

## 快速开始

### 1. 克隆仓库

```bash
git clone <your-repo-url>
cd pangu_canvas_pro
```

### 2. 安装前端依赖

```bash
npm install
```

### 3. 安装后端依赖

```bash
cd server
pip install -r requirements.txt
```

### 4. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env`，填写你的大模型 API Key：

```env
SILICONFLOW_API_KEY=your_api_key_here
SILICONFLOW_BASE_URL=https://api.siliconflow.cn/v1
SILICONFLOW_MODEL=deepseek-ai/DeepSeek-V2.5
```

> 如果只想本地体验演示效果，可将 `DEMO_MODE=true`，此时不会调用真实模型。

### 5. 启动后端

```bash
cd server
python main.py
```

后端默认运行在 `http://localhost:8001`。

### 6. 启动前端

```bash
npm run dev
```

前端默认运行在 `http://localhost:8081`。

## 使用说明

1. 从左侧工具箱拖拽节点到画布
2. 点击节点编辑角色/场景/剧情等属性
3. 从一个节点的右侧连接点拖拽到另一个节点的左侧连接点建立连线
4. 点击顶部「运行」按钮，AI 会自动按拓扑顺序执行工作流
5. 点击「示例」按钮可快速加载《大奉打更人》演示项目

## 演示模式

如果你希望把项目部署到公网或提交到比赛、GitHub，但又不想暴露 API Key，可以开启演示模式：

```env
DEMO_MODE=true
```

开启后：
- 后端不会调用真实大模型
- 所有生成接口都会返回预设的模拟正文
- 前端体验和界面与真实模式完全一致
- 无需配置 API Key 即可完整运行 Demo

## 项目结构

```
pangu_canvas_pro/
├── src/                  # 前端源码
│   ├── components/       # 自定义节点、连线组件
│   ├── constants/        # 节点类型、API 地址
│   ├── hooks/            # 工作流引擎
│   ├── data/             # 示例项目数据
│   └── App.jsx           # 主应用
├── server/               # FastAPI 后端
│   ├── main.py           # API 入口
│   └── requirements.txt  # Python 依赖
├── scripts/              # 工具脚本
├── .env.example          # 环境变量示例
└── README.md             # 本文件
```

## 参赛作品展示

> 本项目参加 **Trae AI 创造力大赛**，赛道：**01 生活娱乐 / 造点新花样**

### 项目截图

| 画布全貌 | 节点编辑 |
| --- | --- |
| ![画布全貌](./docs/screenshots/canvas-overview.png) | ![节点编辑](./docs/screenshots/node-editor.png) |

| AI 运行结果 | 示例项目 |
| --- | --- |
| ![AI 运行结果](./docs/screenshots/ai-run.png) | ![示例项目](./docs/screenshots/example-project.png) |

> 截图请替换为 `docs/screenshots/` 目录下的实际图片。

### 为什么参加这个赛道？

盘古画布 Pro 把「写小说」这件原本孤独、枯燥的事，变成了一种像拼乐高、玩《我的世界》一样的创作游戏。它面向日常生活娱乐中的内容创作需求，让每个人都能更低门槛地讲述自己的故事。

## 参赛信息

- **项目名称**：盘古画布 Pro
- **参赛赛道**：01 生活娱乐 / 造点新花样
- **项目仓库**：https://github.com/HEXINGZHI-STAR/pangu-canvas-pro

## License

MIT
