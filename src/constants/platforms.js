/**
 * 平台（Platform）常量定义
 *
 * 从 AppFull.jsx L52-58 提取，作为单一数据源。
 * 不同平台的写作规则差异，用于 PromptBuilder L03 层注入。
 *
 * 用法：
 *   import { PLATFORMS, getPlatformById } from '../constants/platforms'
 */

export const PLATFORMS = [
  { id: 'qimao', name: '七猫', rule: '爽感>悬念>情感，章末强钩子' },
  { id: 'fanqie', name: '番茄', rule: '300字出冲突，800字一爽点' },
  { id: 'qidian', name: '起点', rule: '设定严谨，逻辑自洽' },
  { id: 'zhihu', name: '知乎', rule: '克制留白，心理恐怖' },
  { id: 'jinjiang', name: '晋江', rule: '细腻五感，情感渗透' },
]

/**
 * 根据 id 获取平台对象
 * @param {string} id
 * @returns {object|undefined}
 */
export function getPlatformById(id) {
  return PLATFORMS.find(p => p.id === id)
}

/**
 * 获取所有平台 id 列表
 * @returns {string[]}
 */
export function getPlatformIds() {
  return PLATFORMS.map(p => p.id)
}

export default PLATFORMS
