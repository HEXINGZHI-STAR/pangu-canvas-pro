export const NODE_TYPES = {
  character: {
    label: '角色',
    color: '#d4af37',
    bg: '#2a1f3d',
    executable: true,
    fields: [
      { key: 'title', label: '角色名称', type: 'text', placeholder: '输入角色名' },
      { key: 'subtitle', label: '英文名/代号', type: 'text', placeholder: '可选' },
      { key: 'gender', label: '性别', type: 'select', options: ['男', '女', '其他', '未知'] },
      { key: 'role', label: '身份/定位', type: 'text', placeholder: '如：主角、反派、导师' },
      { key: 'description', label: '角色描述', type: 'textarea', placeholder: '外貌、性格、背景故事、核心动机…' },
      { key: 'tags', label: '标签', type: 'tags', placeholder: '添加标签回车' }
    ],
    defaultData: {
      title: '未命名角色',
      subtitle: '',
      gender: '未知',
      role: '',
      description: '',
      tags: []
    }
  },
  scene: {
    label: '场景',
    color: '#5d9cec',
    bg: '#1a2a3a',
    executable: true,
    fields: [
      { key: 'title', label: '场景名称', type: 'text', placeholder: '输入场景名' },
      { key: 'sceneType', label: '场景类型', type: 'select', options: ['室内', '室外', '梦境', '战斗', '对话', '回忆'] },
      { key: 'atmosphere', label: '氛围', type: 'text', placeholder: '如：压抑、温馨、紧张' },
      { key: 'description', label: '场景设定', type: 'textarea', placeholder: '空间布局、时间、天气、关键物件…' },
      { key: 'tags', label: '标签', type: 'tags', placeholder: '添加标签回车' }
    ],
    defaultData: {
      title: '未命名场景',
      sceneType: '室内',
      atmosphere: '',
      description: '',
      content: '',
      tags: []
    }
  },
  plot: {
    label: '剧情',
    color: '#ff8c42',
    bg: '#3a241a',
    executable: true,
    fields: [
      { key: 'title', label: '剧情节点', type: 'text', placeholder: '如：第一章转折' },
      { key: 'description', label: '剧情概要', type: 'textarea', placeholder: '冲突、转折、钩子…' },
      { key: 'tags', label: '标签', type: 'tags', placeholder: '添加标签回车' }
    ],
    defaultData: { title: '未命名剧情', description: '', tags: [] }
  },
  chapter: {
    label: '章节',
    color: '#9b59b6',
    bg: '#2d1a3a',
    executable: true,
    fields: [
      { key: 'title', label: '章节标题', type: 'text', placeholder: '如：第一章 惊变' },
      { key: 'description', label: '章节概要', type: 'textarea', placeholder: '本章目标、关键事件…' },
      { key: 'tags', label: '标签', type: 'tags', placeholder: '添加标签回车' }
    ],
    defaultData: { title: '未命名章节', description: '', content: '', outline: '', tags: [] }
  },
  paragraph: {
    label: '段落',
    color: '#1abc9c',
    bg: '#1a3a34',
    executable: true,
    fields: [
      { key: 'title', label: '段落标题', type: 'text', placeholder: '如：开篇入狱' },
      { key: 'content', label: '段落正文', type: 'textarea', placeholder: '在此书写本段正文…' },
      { key: 'tags', label: '标签', type: 'tags', placeholder: '添加标签回车' }
    ],
    defaultData: { title: '未命名段落', content: '', tags: [] }
  },
  item: {
    label: '道具',
    color: '#2ecc71',
    bg: '#1a3a2a',
    executable: true,
    fields: [
      { key: 'title', label: '道具名称', type: 'text', placeholder: '输入道具名' },
      { key: 'description', label: '道具设定', type: 'textarea', placeholder: '外观、功能、来历、限制…' },
      { key: 'tags', label: '标签', type: 'tags', placeholder: '添加标签回车' }
    ],
    defaultData: { title: '未知道具', description: '', tags: [] }
  },
  faction: {
    label: '势力',
    color: '#e74c3c',
    bg: '#3a1a1a',
    executable: false,
    fields: [
      { key: 'title', label: '势力名称', type: 'text', placeholder: '输入势力名' },
      { key: 'description', label: '势力设定', type: 'textarea', placeholder: '背景、信条、成员、与主角关系…' },
      { key: 'tags', label: '标签', type: 'tags', placeholder: '添加标签回车' }
    ],
    defaultData: { title: '未命名势力', description: '', tags: [] }
  },
  aiAgent: {
    label: 'AI Agent',
    color: '#f1c40f',
    bg: '#3a351a',
    executable: true,
    fields: [
      { key: 'title', label: 'Agent 名称', type: 'text', placeholder: '如：盘古综合助手' },
      { key: 'description', label: '任务说明', type: 'textarea', placeholder: '希望 AI 基于前置输入做什么…' },
      { key: 'tags', label: '标签', type: 'tags', placeholder: '添加标签回车' }
    ],
    defaultData: { title: 'AI Agent', description: '', tags: [] }
  },
  styleReference: {
    label: '仿写参考',
    color: '#e91e63',
    bg: '#3a1a2a',
    executable: false,
    fields: [
      { key: 'title', label: '参考书籍', type: 'book-select', placeholder: '选择参考书籍' },
      { key: 'bookId', label: '书籍ID', type: 'hidden', placeholder: '书籍ID' },
      { key: 'genre', label: '题材', type: 'text', placeholder: '如：玄幻、都市、历史', readOnly: true },
      { key: 'styleProfile', label: '文风指纹', type: 'textarea', placeholder: '文风指纹配置…', readOnly: true },
      { key: 'promptInjection', label: 'Prompt注入', type: 'textarea', placeholder: '仿写风格提示…', readOnly: true },
      { key: 'tags', label: '标签', type: 'tags', placeholder: '添加标签回车' }
    ],
    defaultData: { title: '仿写参考', bookId: '', genre: '', styleProfile: '', promptInjection: '', tags: [] }
  },
  input: {
    label: '输入',
    color: '#95a5a6',
    bg: '#2a2a2a',
    executable: false,
    fields: [
      { key: 'title', label: '输入标题', type: 'text', placeholder: '如：核心设定' },
      { key: 'description', label: '内容', type: 'textarea', placeholder: '输入自定义文本…' },
      { key: 'tags', label: '标签', type: 'tags', placeholder: '添加标签回车' }
    ],
    defaultData: { title: '输入节点', description: '', tags: [] }
  }
}

export const NODE_CATEGORIES = [
  {
    label: '创作元素',
    types: ['character', 'scene', 'plot', 'chapter', 'paragraph', 'item', 'faction']
  },
  {
    label: 'AI / 输入',
    types: ['aiAgent', 'input']
  },
  {
    label: '仿写参考',
    types: ['styleReference']
  }
]
