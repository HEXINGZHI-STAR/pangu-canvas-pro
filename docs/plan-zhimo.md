# 盘古AI「纸墨书房」主题重构计划

## Stage 1: 清理旧文件
- [x] 删除 src/App.jsx
- [x] 删除 src/AppNew.jsx  
- [x] 删除 src/AppIntegrated.jsx

## Stage 2: 更新全局配置
- [x] index.html — 添加霞鹜文楷字体CDN，更新标题
- [x] tailwind.config.js — 替换暗色配色为纸墨配色
- [x] src/index.css — 批量替换CSS变量为纸墨书房体系

## Stage 3: 更新共享组件
- [x] src/components/Toast.jsx — 更新为纸墨配色

## Stage 4: 更新主入口
- [x] src/AppFull.jsx — 重写为纸墨主题（保留功能，彻底更新样式）

## 色彩映射（旧→新）
| 旧变量 | 新变量 | 说明 |
|--------|--------|------|
| --bg-void #08080c | --paper #faf8f5 | 主背景 |
| --bg-surface #0f0f14 | --paper-warm #f5f0e8 | 侧边栏/卡片 |
| --bg-elevated #18181f | --paper-warm #f5f0e8 | 面板背景 |
| --bg-elevated-hover | --paper-deep #ede8de | 悬停态 |
| --text-primary #ededf0 | --ink #2c2c2c | 主文本 |
| --text-secondary #9ca3af | --ink-light #5a5550 | 次要文本 |
| --text-tertiary #6b7280 | --ink-faint #8a8580 | 第三级文本 |
| --accent #f59e0b | --lamp #c17817 | Accent色 |
| --success #22c55e | #5a8a5a | 墨绿 |
| --error #ef4444 | #b04545 | 暗红 |
| --info #3b82f6 | #8a5a1a | 改为深琥珀 |
