# 盘古AI 视觉重构方案 v2.0

## 设计理念
从"紫黑金复古风"升级为"深空现代工具风"。参考 Cursor / V0 / Linear 的暗色主题：
- 低饱和、高对比、克制的色彩
- 清晰的层级和信息密度
- 温暖的中性色基调，琥珀金作为唯一accent

## 色彩体系

### 背景色
| 名称 | 值 | 用途 |
|------|-----|------|
| void | #08080c | 最底层背景 |
| surface | #0f0f14 | 主面板背景 |
| elevated | #18181f | 卡片、浮层面板 |
| elevated-hover | #20202a | 悬停态 |
| input | #12121a | 输入框背景 |

### 文本色
| 名称 | 值 | 用途 |
|------|-----|------|
| text-primary | #ededf0 | 主文本 |
| text-secondary | #9ca3af | 次要文本、标签 |
| text-tertiary | #6b7280 | 禁用、占位符 |
| text-muted | #4b5563 | 分割线、水印 |

### 语义色
| 名称 | 值 | 用途 |
|------|-----|------|
| accent | #f59e0b | 主accent（琥珀金）：激活态、按钮、高亮 |
| accent-hover | #fbbf24 | accent悬停 |
| accent-subtle | rgba(245,158,11,0.12) | accent背景、选中态底色 |
| success | #22c55e | 成功 |
| error | #ef4444 | 错误 |
| warning | #f59e0b | 警告 |
| info | #3b82f6 | 信息 |

### 边框
| 名称 | 值 |
|------|-----|
| border | rgba(255,255,255,0.06) |
| border-hover | rgba(255,255,255,0.10) |
| border-active | rgba(245,158,11,0.30) |

## 圆角
| 名称 | 值 |
|------|-----|
| radius-sm | 6px |
| radius-md | 10px |
| radius-lg | 14px |
| radius-xl | 18px |
| radius-full | 9999px |

## 阴影
| 名称 | 值 |
|------|-----|
| shadow-sm | 0 1px 2px rgba(0,0,0,0.3) |
| shadow-md | 0 4px 12px rgba(0,0,0,0.4) |
| shadow-lg | 0 8px 24px rgba(0,0,0,0.5) |
| shadow-accent | 0 0 20px rgba(245,158,11,0.15) |

## 间距体系
基于 4px 基线：4, 8, 12, 16, 20, 24, 32, 40, 48, 64

## 排版
```
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC',
  'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', Helvetica,
  Arial, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji';
```

| 级别 | 尺寸 | 字重 | 行高 |
|------|------|------|------|
| display | 28px | 700 | 1.2 |
| h1 | 22px | 600 | 1.3 |
| h2 | 18px | 600 | 1.4 |
| h3 | 15px | 600 | 1.4 |
| body | 14px | 400 | 1.6 |
| caption | 12px | 400 | 1.5 |
| mono | 13px | 400 | 1.5 | (等宽，用于代码/数据)

## CSS变量 (写入 :root)

```css
:root {
  /* Backgrounds */
  --bg-void: #08080c;
  --bg-surface: #0f0f14;
  --bg-elevated: #18181f;
  --bg-elevated-hover: #20202a;
  --bg-input: #12121a;
  --bg-overlay: rgba(0,0,0,0.7);

  /* Text */
  --text-primary: #ededf0;
  --text-secondary: #9ca3af;
  --text-tertiary: #6b7280;
  --text-muted: #4b5563;

  /* Accent */
  --accent: #f59e0b;
  --accent-hover: #fbbf24;
  --accent-subtle: rgba(245,158,11,0.12);
  --accent-glow: rgba(245,158,11,0.20);

  /* Semantic */
  --success: #22c55e;
  --error: #ef4444;
  --warning: #f59e0b;
  --info: #3b82f6;

  /* Border */
  --border: rgba(255,255,255,0.06);
  --border-hover: rgba(255,255,255,0.10);
  --border-active: rgba(245,158,11,0.30);

  /* Radius */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --radius-xl: 18px;

  /* Shadow */
  --shadow-sm: 0 1px 2px rgba(0,0,0,0.3);
  --shadow-md: 0 4px 12px rgba(0,0,0,0.4);
  --shadow-lg: 0 8px 24px rgba(0,0,0,0.5);
  --shadow-accent: 0 0 20px rgba(245,158,11,0.15);

  /* Transition */
  --transition-fast: 0.15s ease;
  --transition-normal: 0.25s ease;
}
```

## 关键组件样式规范

### 按钮
- Primary: bg-accent, text-black, font-600, radius-md, padding 10px 18px
- Secondary: bg-transparent, border border, text-primary, hover:bg-elevated
- Ghost: bg-transparent, text-secondary, hover:text-primary

### 卡片
- bg-elevated, border border, radius-lg, padding 20px
- hover: border-hover, shadow-md

### 输入框
- bg-input, border border, radius-md, padding 10px 14px
- focus: border-active, shadow-accent

### 导航项
- padding 8px 14px, radius-md, text-secondary
- hover: text-primary, bg-elevated
- active: text-accent, bg-accent-subtle

### 标签/徽章
- bg-accent-subtle, text-accent, radius-full, padding 2px 10px, font-size 12px

## 旧变量映射（用于替换）
| 旧变量 | 新变量 |
|--------|--------|
| #0f0a16 / var(--pangu-bg) | var(--bg-void) |
| #1a1225 / var(--pangu-panel) | var(--bg-surface) |
| #251a33 / var(--pangu-panel-light) | var(--bg-elevated) |
| #3a2f4d / var(--pangu-border) | var(--border) |
| #d4af37 / var(--pangu-gold) | var(--accent) |
| #e91e63 / var(--pangu-pink) | var(--error) |
| #5d9cec / var(--pangu-blue) | var(--info) |
| #2ecc71 / var(--pangu-green) | var(--success) |
| #e8e0f0 / var(--pangu-text) | var(--text-primary) |
| #9b8db0 / var(--pangu-text-dim) | var(--text-secondary) |
| #e74c3c / var(--pangu-danger) | var(--error) |
