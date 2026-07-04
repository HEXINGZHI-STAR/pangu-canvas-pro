/**
 * 盘古画布 — 引擎注册中心（前端插件系统）
 *
 * 设计理念（借鉴 VS Code Extension API / React Pluggable 模式）：
 * - 引擎面板通过 register() 注册，不再在 WriterView 中 hardcode 19 个 if/else
 * - 每个注册项包含：引擎元数据 + 面板组件 + 图标 + 分类
 * - WriterView 从注册表动态渲染工具栏按钮和面板
 *
 * 用法：
 *   import { engineRegistry } from '../core/EngineRegistry.js'
 *   engineRegistry.register({ id: 'quality', name: '质量评审', icon: Shield, component: QualityPanel, category: 'quality' })
 *   const panels = engineRegistry.getAll()  // [{ id, name, icon, component, category, ... }]
 */

/**
 * @typedef {Object} EnginePanelRegistration
 * @property {string} id - 引擎唯一 ID
 * @property {string} name - 显示名称
 * @property {string} description - 简短描述
 * @property {React.ComponentType} icon - Lucide 图标组件
 * @property {React.ComponentType} component - 面板 React 组件
 * @property {string} category - 分类 ID
 * @property {string} categoryName - 分类显示名
 * @property {number} categoryOrder - 分类排序权重
 */

class EngineRegistry {
  constructor() {
    /** @type {Map<string, EnginePanelRegistration>} */
    this._engines = new Map()
    /** @type {Map<string, {name: string, order: number}>} */
    this._categories = new Map()
  }

  /**
   * 注册一个分类
   */
  registerCategory(id, name, order = 99) {
    this._categories.set(id, { name, order })
  }

  /**
   * 注册一个引擎面板
   */
  register(config) {
    const cat = this._categories.get(config.category) || { name: config.category, order: 99 }
    this._engines.set(config.id, {
      ...config,
      categoryName: cat.name,
      categoryOrder: cat.order,
    })
    return this
  }

  /**
   * 批量注册
   */
  registerAll(configs) {
    configs.forEach(c => this.register(c))
    return this
  }

  /**
   * 获取单个引擎配置
   */
  get(id) {
    return this._engines.get(id)
  }

  /**
   * 获取所有引擎（按分类排序）
   */
  getAll() {
    const list = Array.from(this._engines.values())
    return list.sort((a, b) => {
      if (a.categoryOrder !== b.categoryOrder) return a.categoryOrder - b.categoryOrder
      return a.id.localeCompare(b.id)
    })
  }

  /**
   * 按分类分组获取
   */
  getByCategory() {
    const grouped = {}
    for (const engine of this.getAll()) {
      const cat = engine.categoryName
      if (!grouped[cat]) grouped[cat] = []
      grouped[cat].push(engine)
    }
    return grouped
  }

  /**
   * 获取所有分类
   */
  getCategories() {
    return Array.from(this._categories.entries())
      .map(([id, info]) => ({ id, name: info.name, order: info.order }))
      .sort((a, b) => a.order - b.order)
  }
}

/** 全局单例 */
export const engineRegistry = new EngineRegistry()

export default engineRegistry
