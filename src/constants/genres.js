/**
 * 流派（Genre）常量定义
 *
 * 从 AppFull.jsx L43-50 提取，作为单一数据源。
 * AppFull.jsx 和 agent.js 均可引用此文件，避免重复定义。
 *
 * 用法：
 *   import { GENRES, getGenreById } from '../constants/genres'
 */

export const GENRES = [
  { id: 'xuanhuan', name: '玄幻/仙侠', desc: '修炼、境界、法宝' },
  { id: 'history', name: '历史/权谋', desc: '朝堂、战争、谋略' },
  { id: 'urban', name: '都市', desc: '日常、商战、异能' },
  { id: 'sci-fi', name: '科幻', desc: '星际、AI、未来' },
  { id: 'mystery', name: '悬疑/无限流', desc: '解谜、恐怖、轮回' },
  { id: 'healing', name: '治愈', desc: '温暖、日常、成长' },
]

/**
 * 根据 id 获取流派对象
 * @param {string} id
 * @returns {object|undefined}
 */
export function getGenreById(id) {
  return GENRES.find(g => g.id === id)
}

/**
 * 获取所有流派 id 列表
 * @returns {string[]}
 */
export function getGenreIds() {
  return GENRES.map(g => g.id)
}

export default GENRES
