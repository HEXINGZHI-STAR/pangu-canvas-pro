# 工作流重构计划 (WorkflowPanel v4.0)

## 目标
将AppFull.jsx中内联的WorkflowPanel重构为独立组件，符合深夜书房v4.0设计规范。

## 设计要点
1. **一键生成模式**：顶部大输入框+"🚀 一键生成"按钮，像设计文档中描述的那样
2. **手动模式切换**：W0-W5步骤条，可点击切换
3. **当前步骤详情**：左侧卡片，包含输入、执行按钮、进度条
4. **结果面板**：右侧卡片，显示质检报告、对比模式、历史版本
5. **墨水加载动画**：CSS radial-gradient模拟墨水晕染效果
6. **所有色彩使用CSS变量**，严禁v3旧色值和紫色

## 文件变更
1. 新建 `./src/components/WorkflowPanel.jsx`
2. 修改 `./src/AppFull.jsx`：导入WorkflowPanel，移除内联定义

## 组件接口
```jsx
export default function WorkflowPanel({
  stages,          // WRITING_STAGES数组
  currentStage,    // 当前阶段索引
  onStageSelect,   // 选择阶段回调
  onRunStage,      // 运行阶段回调
  loading,         // 是否加载中
  results,         // 结果数组
  content,         // 当前内容
})
```
