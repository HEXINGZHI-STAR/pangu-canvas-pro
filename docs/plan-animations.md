# Phase 3 v4.0 全局动画打磨 — 执行计划

## 目标
为盘古AI v4.0 添加三种全局动画系统：
1. 翻书页面切换动画（Page Turn）
2. 墨水晕染加载动画（Ink Loader）
3. 键盘快捷键可视化（Keyboard Shortcut Hints）

---

## 阶段一：创建新组件

### 1.1 InkLoader.jsx
- 墨水晕染加载动画组件
- 使用 CSS radial-gradient + 关键帧动画
- 多层涟漪扩散效果，模拟墨滴在纸上晕开
- 可复用，支持自定义文字

### 1.2 KeyboardShortcutProvider.jsx
- React Context，提供全局 Cmd/Ctrl 按下状态
- 监听 keydown/keyup/blur 事件
- 所有子组件可通过 context 获取 isCmdPressed

### 1.3 ShortcutBadge.jsx
- 小型快捷键标签组件（Linear 风格）
- 仅在 Cmd 按下时显示
- 琥珀色边框，深色背景

---

## 阶段二：修改 AppFull.jsx

### 2.1 页面切换动画
- 在 main 区域包裹 `page-turn-wrapper`
- 使用 `key={activeTab}` 强制重渲染，触发动画
- CSS: translateX + rotateY + opacity，模拟翻书

### 2.2 键盘快捷键集成
- 包裹 `KeyboardShortcutProvider`
- 全局监听 ⌘K → 打开 CommandPalette
- 全局监听 ⌘+数字 → 切换标签
- 侧边栏导航项显示 ShortcutBadge
- 底部显示 ⌘K 搜索提示

### 2.3 墨水加载器集成
- 写作流程加载时显示 InkLoader
- 写作生成时显示 InkLoader

### 2.4 命令面板集成
- 导入现有 CommandPalette
- 映射命令面板 view → AppFull activeTab
- 在 main 区域上方渲染

---

## 阶段三：CSS 动画

### 3.1 翻书动画
- `@keyframes page-turn-enter` — 从右侧滑入+旋转
- `@keyframes page-turn-exit` — 向左滑出+旋转
- 主内容区使用 perspective 增强 3D 感

### 3.2 墨水动画
- `@keyframes ink-spread` — 墨滴扩散
- `@keyframes ink-fade` — 透明度渐变
- 多层涟漪，不同延迟和速度
- 中央文字渐变显现

### 3.3 快捷键提示动画
- `.shortcut-badge` — 小型琥珀标签
- 出现/消失使用淡入淡出
- 固定在元素右上角

---

## 输出文件
- `src/components/InkLoader.jsx`
- `src/components/KeyboardShortcutProvider.jsx`
- `src/components/ShortcutBadge.jsx`
- `src/AppFull.jsx`（修改）
- `src/index.css`（追加动画）
