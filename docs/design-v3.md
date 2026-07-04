# 盘古AI 视觉方案 v3.0 — 纸墨书房

## 核心理念
不是工厂，是书房。不是工具，是纸墨。

深夜。一盏暖光灯。一张木桌。一叠好纸。一支顺手的笔。
这就是盘古AI v3.0 要给人的感觉。

## 设计原则
1. **纸墨为底**：界面像优质纸张，文字像好墨水
2. **台灯为引**：唯一的暖色accent，像一盏温柔的台灯
3. **呼吸为间**：大量留白，元素之间像字与字之间的行距
4. **隐为显**：不常用的功能隐藏，常用的功能顺手
5. **写为主角**：写作区域占屏幕80%以上

## 色彩体系

### 背景（纸张系）
| 名称 | 值 | 感觉 |
|------|-----|------|
| paper | #faf8f5 | 主背景，像优质道林纸 |
| paper-warm | #f5f0e8 | 侧边栏、卡片，像书页边缘微微泛黄 |
| paper-deep | #ede8de | 悬停态、选中态 |
| ink-bg | #f0ece6 | 输入框、对话框背景 |
| night | #1e1e1e | 夜间模式背景（可选） |

### 文字（墨水系）
| 名称 | 值 | 感觉 |
|------|-----|------|
| ink | #2c2c2c | 主文本，像浓黑的墨 |
| ink-light | #5a5550 | 次要文本，像淡墨 |
| ink-faint | #8a8580 | 占位符、水印，像铅笔草稿 |
| ink-ghost | #b5b0a8 | 禁用态 |

### Accent（台灯系）
| 名称 | 值 | 感觉 |
|------|-----|------|
| lamp | #c17817 | 主accent，像黄铜台灯的暖光 |
| lamp-soft | rgba(193,120,23,0.10) | 选中背景 |
| lamp-glow | rgba(193,120,23,0.20) | 焦点光环 |
| lamp-text | #8a5a1a | 深琥珀，用于文字高亮 |

### 语义色（极低饱和度）
| 名称 | 值 |
|------|-----|
| success | #5a8a5a | 墨绿，像松烟 |
| error | #b04545 | 暗红，像朱砂 |
| warning | #b8860b | 暗金 |

### 边框
| 名称 | 值 |
|------|-----|
| border | rgba(0,0,0,0.06) |
| border-hover | rgba(0,0,0,0.10) |
| border-lamp | rgba(193,120,23,0.25) |

## 排版
```
font-family: 'LXGW WenKai', 'PingFang SC', 'Microsoft YaHei', 
  -apple-system, BlinkMacSystemFont, sans-serif;
```
优先使用「霞鹜文楷」（开源中文字体，文艺感），回退到系统字体。

| 级别 | 尺寸 | 字重 | 行高 | 感觉 |
|------|------|------|------|------|
| display | 24px | 600 | 1.4 | 书名/大标题 |
| h1 | 20px | 600 | 1.5 | 页面标题 |
| h2 | 16px | 600 | 1.5 | 卡片标题 |
| h3 | 14px | 500 | 1.5 | 小标题 |
| body | 15px | 400 | 1.75 | 正文（写作区用1.8行距） |
| caption | 12px | 400 | 1.5 | 注释、元信息 |
| editor | 17px | 400 | 1.8 | 编辑器专用 |

## 圆角
| 名称 | 值 | 感觉 |
|------|-----|------|
| radius-sm | 4px | 按钮、小标签 |
| radius-md | 8px | 卡片、输入框 |
| radius-lg | 12px | 面板、弹窗 |
| radius-xl | 16px | 大卡片 |

## 阴影（极克制）
| 名称 | 值 |
|------|-----|
| shadow-sm | 0 1px 3px rgba(0,0,0,0.04) |
| shadow-md | 0 4px 12px rgba(0,0,0,0.06) |
| shadow-lg | 0 8px 24px rgba(0,0,0,0.08) |

## 间距
基于 8px 基线，但大量使用 24px、32px、48px 创造呼吸感。

## 布局原则

### 整体结构
```
+---+------------------------------+---+
|   |                              |   |
| 导|        写作区域 (80%)        | A |
| 航|                              | g |
|   |                              | e |
|   |                              | n |
|   |                              | t |
|   |                              |   |
+---+------------------------------+---+
```
- 左侧导航栏：64px 宽，极简图标，可收起
- 中间写作区：占据绝大部分空间
- 右侧Agent面板：280px，可收起，像书桌旁的一个便签

### 写作界面
- 编辑器像一张A4纸放在桌上
- 最大宽度 720px 居中
- 上下有大量留白（像页边距）
- 没有边框，只靠阴影和背景色区分
- 光标是温暖的琥珀色

### Agent对话
- 像一张便签纸贴在桌边
- 对话框像手写便签，圆角、微微的纸张纹理感
- AI回复用淡墨灰，用户输入用浓墨

## 动效原则
- 所有过渡 0.2s ease
- 没有弹跳、没有弹性
- 像翻书页一样平滑
- 焦点状态像台灯照亮一小块区域

## CSS变量 (:root)

```css
:root {
  /* 纸张 */
  --paper: #faf8f5;
  --paper-warm: #f5f0e8;
  --paper-deep: #ede8de;
  --paper-night: #1e1e1e;
  --ink-bg: #f0ece6;

  /* 墨水 */
  --ink: #2c2c2c;
  --ink-light: #5a5550;
  --ink-faint: #8a8580;
  --ink-ghost: #b5b0a8;

  /* 台灯 */
  --lamp: #c17817;
  --lamp-soft: rgba(193,120,23,0.10);
  --lamp-glow: rgba(193,120,23,0.20);
  --lamp-text: #8a5a1a;

  /* 语义 */
  --success: #5a8a5a;
  --error: #b04545;
  --warning: #b8860b;

  /* 边框 */
  --border: rgba(0,0,0,0.06);
  --border-hover: rgba(0,0,0,0.10);
  --border-lamp: rgba(193,120,23,0.25);

  /* 圆角 */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;

  /* 阴影 */
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.04);
  --shadow-md: 0 4px 12px rgba(0,0,0,0.06);
  --shadow-lg: 0 8px 24px rgba(0,0,0,0.08);

  /* 过渡 */
  --transition-fast: 0.15s ease;
  --transition-normal: 0.2s ease;
}
```

## 组件规范

### 按钮
- **Primary**: bg-lamp, text-white, font-500, radius-sm, padding 8px 16px
  - hover: 亮度+5%
  - 像一枚黄铜书签
- **Secondary**: bg-transparent, border border, text-ink-light, radius-sm
  - hover: bg-paper-deep
  - 像铅笔轻划的痕迹
- **Ghost**: 纯文字，无背景，text-ink-faint
  - hover: text-ink

### 卡片/面板
- bg-paper-warm, radius-lg
- 无显式边框，只靠bg色区分
- hover: shadow-md

### 输入框
- bg-ink-bg, radius-md, padding 10px 14px
- border: 1px solid transparent
- focus: border-lamp, shadow-lamp-glow
- placeholder: ink-faint

### 导航项
- 64px宽，垂直排列
- 图标居中，无文字标签（hover时显示tooltip）
- 未选中: ink-faint
- 选中: lamp, 左侧3px lamp色条

### 标签/徽章
- bg-lamp-soft, text-lamp-text, radius-sm, padding 2px 8px
- 像一页书里夹着的书签
