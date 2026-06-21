import { useCallback } from 'react'
import { NODE_TYPES } from '../constants/nodeTypes'
import { API_ENDPOINTS } from '../constants/api'

// 拓扑排序：根据连线关系确定执行顺序
function topologicalSort(nodes, edges) {
  const graph = new Map()
  const inDegree = new Map()

  nodes.forEach(node => {
    graph.set(node.id, [])
    inDegree.set(node.id, 0)
  })

  edges.forEach(edge => {
    // source -> target 表示 source 执行完后 target 执行
    graph.get(edge.source).push(edge.target)
    inDegree.set(edge.target, inDegree.get(edge.target) + 1)
  })

  const queue = []
  inDegree.forEach((degree, id) => {
    if (degree === 0) queue.push(id)
  })

  const result = []
  while (queue.length > 0) {
    const current = queue.shift()
    result.push(current)
    graph.get(current).forEach(next => {
      inDegree.set(next, inDegree.get(next) - 1)
      if (inDegree.get(next) === 0) queue.push(next)
    })
  }

  if (result.length !== nodes.length) {
    throw new Error('工作流存在循环依赖，无法执行')
  }

  return result
}

// 收集某个节点的所有前置输入
function collectInputs(nodeId, edges, nodeOutputs) {
  const inputs = []
  edges.forEach(edge => {
    if (edge.target === nodeId && nodeOutputs[edge.source]) {
      inputs.push({
        from: edge.source,
        type: edge.data?.type || 'data',
        content: nodeOutputs[edge.source]
      })
    }
  })
  return inputs
}

// 盘古小说创作法核心要素
function buildPanguContext(node, allNodes) {
  // 从关联节点提取世界观/冲突等核心信息
  const related = allNodes.filter(n => {
    if (n.id === node.id) return false
    const type = n.data?.type
    return ['scene', 'plot', 'chapter', 'faction', 'input', 'aiAgent'].includes(type)
  })

  let ctx = ''
  if (node.data.genre || node.data.audience || node.data.tone) {
    ctx += `\n【盘古小说定位】\n`
    if (node.data.genre) ctx += `题材/世界观：${node.data.genre}\n`
    if (node.data.audience) ctx += `目标受众：${node.data.audience}\n`
    if (node.data.tone) ctx += `情绪基调：${node.data.tone}\n`
    if (node.data.conflict) ctx += `核心冲突：${node.data.conflict}\n`
    if (node.data.setting) ctx += `世界观/关键场景：${node.data.setting}\n`
    if (node.data.hooks?.length) ctx += `悬念钩子：${node.data.hooks.join(' / ')}\n`
  }

  if (related.length > 0) {
    ctx += `\n【盘古关联设定】\n`
    related.slice(0, 5).forEach(n => {
      const label = NODE_TYPES[n.data.type]?.label || n.data.type
      ctx += `- [${label}] ${n.data.title}：${n.data.description || '暂无描述'}\n`
    })
  }

  return ctx
}

// 构建节点 Prompt
function buildNodePrompt(node, allNodes, edges, nodeOutputs) {
  const config = NODE_TYPES[node.data.type]
  const inputs = collectInputs(node.id, edges, nodeOutputs)

  let prompt = `【节点任务】${config.label}：${node.data.title}\n\n`

  // 节点自身设定
  prompt += `【当前节点信息】\n`
  prompt += `标题：${node.data.title}\n`
  if (node.data.subtitle) prompt += `副标题/英文名：${node.data.subtitle}\n`
  if (node.data.description) prompt += `描述：${node.data.description}\n`

  // 新增类型专属字段
  if (node.data.gender) prompt += `性别：${node.data.gender}\n`
  if (node.data.role) prompt += `身份/定位：${node.data.role}\n`
  if (node.data.sceneType) prompt += `场景类型：${node.data.sceneType}\n`
  if (node.data.atmosphere) prompt += `氛围：${node.data.atmosphere}\n`

  if (node.data.tags?.length) prompt += `标签：${node.data.tags.join(', ')}\n`

  // 盘古小说精华上下文
  prompt += buildPanguContext(node, allNodes)

  // 引用关系前置输入
  if (inputs.length > 0) {
    prompt += `\n【前置输入】\n`
    inputs.forEach((input, i) => {
      const fromNode = allNodes.find(n => n.id === input.from)
      prompt += `[输入${i + 1}] 来自 ${fromNode?.data.title || input.from}（${input.type}）：\n${input.content}\n\n`
    })
  }

  // 引用型关系（reference）：收集引用设定但不做为输入
  const references = edges.filter(e => e.target === node.id && e.data?.type === 'reference')
  if (references.length > 0) {
    prompt += `\n【参考设定】\n`
    references.forEach(ref => {
      const refNode = allNodes.find(n => n.id === ref.source)
      if (refNode) {
        prompt += `- ${refNode.data.title}：${refNode.data.description || ''}\n`
        if (refNode.data.gender) prompt += `  性别：${refNode.data.gender}\n`
        if (refNode.data.role) prompt += `  身份：${refNode.data.role}\n`
        if (refNode.data.sceneType) prompt += `  场景类型：${refNode.data.sceneType}\n`
        if (refNode.data.atmosphere) prompt += `  氛围：${refNode.data.atmosphere}\n`
      }
    })
  }

  // 任务指令
  prompt += `\n【盘古小说创作要求】\n`
  prompt += `你是一位专业中文网络小说作家，熟悉各大平台节奏与读者爽点。请严格按以下要求输出：\n`

  switch (node.data.type) {
    case 'character':
      prompt += `1. 生成一份角色小传，包含：核心性格、外貌关键词、人物前史、目标与动机、软肋、成长弧线。\n`
      prompt += `2. 给出 3 句符合身份的标志性台词（可含英文）。\n`
      prompt += `3. 说明该角色在「起承转合」中可能承担的戏剧功能。`
      break
    case 'scene':
      prompt += `1. 生成一段可直接嵌入正文的小说场景，字数 500–1200 字。\n`
      prompt += `2. 突出五感体验、空间层次和情绪渲染，开头要抓人，结尾留余韵或悬念。\n`
      prompt += `3. 场景需服务于核心冲突，并暗示后续情节走向。`
      break
    case 'item':
      prompt += `1. 生成道具设定：外观、来历、功能、限制条件。\n`
      prompt += `2. 说明道具的象征意义和在关键剧情中的用途。`
      break
    case 'plot':
      prompt += `1. 生成一个关键桥段/情节大纲，按「起→承→转→合」四段呈现。\n`
      prompt += `2. 每段都要有明确的冲突推进和情绪变化，结尾留钩子。`
      break
    case 'chapter':
      prompt += `1. 生成完整小说章节，3000–5000 字，专业分段、对话自然。\n`
      prompt += `2. 章节结构按「起（引入+钩子）→承（推进+冲突升级）→转（反转/高潮）→合（收尾+下章钩子）」展开。\n`
      prompt += `3. 注重心理描写、场景渲染、人物互动，结尾必须有悬念或情感落点。`
      break
    case 'aiText':
      prompt += `1. 基于前置输入生成/改写一段高质量小说文本。\n`
      prompt += `2. 保持网文节奏，段落短、冲突密、情绪足。`
      break
    case 'aiImage':
      prompt += `1. 基于前置输入生成一段详细英文 AI 绘图提示词。\n`
      prompt += `2. 提示词需包含：主体、风格、光影、构图、氛围、质量词。`
      break
    case 'aiAgent':
      prompt += `1. 你是盘古综合 Agent，基于所有前置输入与参考设定，输出完整、连贯、高质量的小说内容。\n`
      prompt += `2. 内容需体现题材特色、目标受众爽点、核心冲突与悬念钩子。`
      break
    default:
      prompt += `请基于以上信息生成相关内容，注意网络小说节奏与可读性。`
  }

  prompt += `\n\n【输出格式】\n直接输出内容，不要加"好的"、"明白了"等开场白。`

  return prompt
}

// 模拟执行节点（当后端不可用时）
function mockExecute(node, inputs) {
  return new Promise(resolve => {
    setTimeout(() => {
      const config = NODE_TYPES[node.data.type]
      const title = node.data.title || config.label
      const desc = node.data.description || ''
      const inputSummaries = inputs.map(i => i.content.slice(0, 80)).join(' / ')

      let output = ''

      if (node.data.type === 'chapter' || node.data.type === 'scene') {
        output = `第${Math.floor(Math.random() * 9) + 1}节 ${title}\n\n`
        output += inputs.length > 0
          ? `${inputSummaries}……\n\n`
          : ''
        output += `${desc}\n\n`
        output += `（以下为正文示例，实际运行时配置 API 后将由模型生成完整内容）\n\n`
        output += `窗外的风带着几分凉意，吹得烛火微微摇曳。\n\n`
        output += `许七安缓缓睁开眼睛，入目的是一片昏暗。空气中弥漫着潮湿与腐朽混杂的气味，耳边传来远处牢房里的低语与铁链拖曳的声响。他下意识地握紧拳头，指甲嵌入掌心，真实的痛感让他意识到——这不是梦。\n\n`
        output += `"税银案……"他低声念出这三个字，眉头紧锁。\n\n`
        output += `原主的记忆如潮水般涌来：大奉王朝、捕快身份、被栽赃入狱、三日之后便是问斩。他必须在这短短时间内找到翻案的线索。\n\n`
        output += `许七安站起身，走到牢门前，借着走廊尽头微弱的火光打量四周。忽然，他的目光落在墙角一处不起眼的划痕上——那是一道新鲜的刻痕，形状怪异，不像是囚犯无聊时留下的。\n\n`
        output += `他蹲下身，指尖轻轻抚过那道痕迹，嘴角微微上扬。\n\n`
        output += `"原来如此。"\n\n`
        output += `夜色渐深，牢狱里的呼吸声渐渐平稳。许七安靠在墙边，闭上眼睛，脑海中已经开始推演明日的每一步棋。他要让那些把他送进大牢的人明白，这个时代，还有一位来自异世的棋手。`
      } else if (node.data.type === 'character') {
        output = `【${title}·角色小传】\n\n`
        output += `核心性格：机敏、隐忍、嘴硬心软，擅长在绝境中寻找突破口。\n`
        output += `外貌关键词：修长眉眼、常带倦意、指节分明（便于刻画推理时的动作）。\n`
        output += `人物前史：${desc}\n\n`
        output += `目标与动机：洗清冤屈，查明税银案真相，保护身边之人。\n`
        output += `软肋：对故土的疏离感与对认同的渴望，容易因"被信任"而冲动。\n`
        output += `成长弧线：从被动求生到主动布局，最终成为左右王朝风云的关键人物。\n\n`
        output += `标志性台词：\n`
        output += `1. "这案子，没那么简单。"\n`
        output += `2. "你们大奉人，说话都喜欢绕弯子吗？"\n`
        output += `3. "让我出去，我给你们一个真相。"`
      } else if (node.data.type === 'plot') {
        output = `【${title}·桥段大纲】\n\n`
        output += `起：${desc} 主角在绝境中醒来，梳理已知信息，发现案件关键破绽。\n\n`
        output += `承：主角利用捕快身份残存的人脉，巧妙套取线索，同时避开幕后黑手的监视。\n\n`
        output += `转：当所有证据指向一个"不可能"的人时，主角以一次大胆的反转让真凶露出马脚。\n\n`
        output += `合：案件暂告段落，但更大的阴谋浮出水面，留下通向下一个高潮的钩子。`
      } else {
        output = `【${config.label}：${title}】\n\n`
        output += `${desc}\n\n`
        output += `（基于 ${inputs.length} 个前置输入生成的模拟内容。配置模型 API 后可获得由 AI 生成的完整文本。）`
      }

      resolve(output)
    }, 1000)
  })
}

export function useWorkflowEngine() {
  // 执行单个节点
  const executeNode = useCallback(async (node, allNodes, edges, nodeOutputs, modelConfig, signal) => {
    const prompt = buildNodePrompt(node, allNodes, edges, nodeOutputs)

    try {
      const response = await fetch(API_ENDPOINTS.GENERATE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          mode: 'script',
          api_key: modelConfig.apiKey,
          base_url: modelConfig.baseUrl,
          model: modelConfig.model,
          temperature: modelConfig.temperature,
          max_tokens: 2000
        }),
        signal
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: `HTTP ${response.status}` }))
        const detail = typeof errorData.detail === 'string' ? errorData.detail : JSON.stringify(errorData.detail)
        throw new Error(detail || `HTTP ${response.status}`)
      }

      const data = await response.json()
      return { success: true, output: data.content, model: data.model }
    } catch (error) {
      if (error.name === 'AbortError') throw error
      const msg = error?.message || (typeof error === 'object' ? JSON.stringify(error) : String(error))
      console.warn('节点执行失败，使用模拟输出:', msg)
      const fallback = await mockExecute(node, collectInputs(node.id, edges, nodeOutputs))
      return { success: true, output: fallback, model: 'mock' }
    }
  }, [])

  // 执行整个工作流
  const runWorkflow = useCallback(async (nodes, edges, modelConfig, callbacks) => {
    const { onNodeStart, onNodeComplete, onNodeError, onLog } = callbacks || {}
    const nodeMap = new Map(nodes.map(n => [n.id, n]))
    const nodeOutputs = {}
    const controller = new AbortController()

    onLog?.({ type: 'info', message: '开始分析工作流...' })

    let executionOrder
    try {
      executionOrder = topologicalSort(nodes, edges)
      onLog?.({ type: 'info', message: `工作流排序完成，共 ${executionOrder.length} 个节点` })
    } catch (error) {
      onLog?.({ type: 'error', message: error.message })
      return { success: false, error: error.message }
    }

    for (const nodeId of executionOrder) {
      const node = nodeMap.get(nodeId)
      const config = NODE_TYPES[node.data.type]

      if (!config.executable) {
        onLog?.({ type: 'info', message: `跳过非执行节点：${node.data.title}` })
        continue
      }

      onNodeStart?.(nodeId)
      onLog?.({ type: 'info', message: `开始执行：${node.data.title}` })

      try {
        const result = await executeNode(node, nodes, edges, nodeOutputs, modelConfig, controller.signal)
        nodeOutputs[nodeId] = result.output
        onNodeComplete?.(nodeId, result)
        onLog?.({ type: 'success', message: `${node.data.title} 执行完成${result.model === 'mock' ? '（模拟）' : ''}` })
      } catch (error) {
        onNodeError?.(nodeId, error)
        onLog?.({ type: 'error', message: `${node.data.title} 执行失败：${error.message}` })
        return { success: false, error: error.message, outputs: nodeOutputs }
      }
    }

    onLog?.({ type: 'success', message: '工作流执行完成！' })
    return { success: true, outputs: nodeOutputs }
  }, [executeNode])

  return { runWorkflow }
}
