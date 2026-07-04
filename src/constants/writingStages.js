/**
 * 写作阶段（Writing Stages）常量定义
 *
 * 从 AppFull.jsx L60-67 提取，作为单一数据源。
 * 对应后端 pangu_core/stages.py 的 W0-W5 五车间流水线。
 *
 * 阶段说明：
 *   W0 - 主旨锚定：确定故事核心钩子
 *   W1 - 设定预处理：建立世界观和角色
 *   W2 - 正文初稿：生成章节初稿
 *   W3 - 逻辑质检：检查逻辑一致性
 *   W4 - 文笔精修：优化文字质量
 *   W5 - 导出收尾：完成并导出
 *
 * 用法：
 *   import { WRITING_STAGES, getStageById } from '../constants/writingStages'
 */

import { Target, Globe, PenTool, Shield, Palette, Download } from 'lucide-react'

export const WRITING_STAGES = [
  { id: 0, name: 'W0', title: '主旨锚定', desc: '确定故事核心钩子', icon: Target },
  { id: 1, name: 'W1', title: '设定预处理', desc: '建立世界观和角色', icon: Globe },
  { id: 2, name: 'W2', title: '正文初稿', desc: '生成章节初稿', icon: PenTool },
  { id: 3, name: 'W3', title: '逻辑质检', desc: '检查逻辑一致性', icon: Shield },
  { id: 4, name: 'W4', title: '文笔精修', desc: '优化文字质量', icon: Palette },
  { id: 5, name: 'W5', title: '导出收尾', desc: '完成并导出', icon: Download },
]

/**
 * 根据 id 获取阶段对象
 * @param {number} id - 阶段 ID (0-5)
 * @returns {object|undefined}
 */
export function getStageById(id) {
  return WRITING_STAGES.find(s => s.id === id)
}

/**
 * 根据 name 获取阶段对象
 * @param {string} name - 阶段名 (W0-W5)
 * @returns {object|undefined}
 */
export function getStageByName(name) {
  return WRITING_STAGES.find(s => s.name === name)
}

/**
 * 获取阶段总数
 * @returns {number}
 */
export function getStageCount() {
  return WRITING_STAGES.length
}

export default WRITING_STAGES
