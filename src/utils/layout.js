import dagre from 'dagre';

const NODE_WIDTH = 200;
const NODE_HEIGHT = 60;

export function getLayoutedElements(nodes, edges, direction = 'LR') {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({ rankdir: direction });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    return {
      ...node,
      position: {
        x: nodeWithPosition.x - NODE_WIDTH / 2,
        y: nodeWithPosition.y - NODE_HEIGHT / 2,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
}

export function buildMindMapFromBook(book, chapters) {
  const nodes = [];
  const edges = [];
  
  let idCounter = 0;
  
  const rootNode = {
    id: `node-${++idCounter}`,
    type: 'custom',
    position: { x: 0, y: 0 },
    data: {
      type: 'chapter',
      title: book.title,
      subtitle: `${book.chapter_count}章 · ${book.word_count}字`,
      description: book.genre || '未知题材',
      tags: ['root'],
      bookId: book.id
    }
  };
  nodes.push(rootNode);
  
  const chaptersPerLevel = 10;
  const totalChapters = Math.min(chapters.length, 50);
  
  const bookChapters = chapters.slice(0, totalChapters);
  
  for (let i = 0; i < bookChapters.length; i += chaptersPerLevel) {
    const groupNode = {
      id: `node-${++idCounter}`,
      type: 'custom',
      position: { x: 0, y: 0 },
      data: {
        type: 'plot',
        title: `第${Math.floor(i / chaptersPerLevel) + 1}部分`,
        subtitle: `章节 ${i + 1}-${Math.min(i + chaptersPerLevel, totalChapters)}`,
        description: '',
        tags: ['group']
      }
    };
    nodes.push(groupNode);
    edges.push({
      id: `edge-${rootNode.id}-${groupNode.id}`,
      source: rootNode.id,
      target: groupNode.id,
      type: 'custom',
      data: { type: 'hierarchy' }
    });
    
    const end = Math.min(i + chaptersPerLevel, totalChapters);
    for (let j = i; j < end; j++) {
      const chapter = bookChapters[j];
      const chapterNode = {
        id: `node-${++idCounter}`,
        type: 'custom',
        position: { x: 0, y: 0 },
        data: {
          type: 'chapter',
          title: chapter.title,
          subtitle: `第${chapter.chapter_num}章`,
          description: '',
          tags: ['chapter'],
          chapterId: chapter.id
        }
      };
      nodes.push(chapterNode);
      edges.push({
        id: `edge-${groupNode.id}-${chapterNode.id}`,
        source: groupNode.id,
        target: chapterNode.id,
        type: 'custom',
        data: { type: 'hierarchy' }
      });
    }
  }
  
  return getLayoutedElements(nodes, edges, 'LR');
}

export function buildSimpleMindMap(nodes, edges) {
  const hasEdges = edges && edges.length > 0;
  if (!hasEdges) {
    const centerX = 400;
    const centerY = 300;
    const layoutedNodes = nodes.map((node, index) => ({
      ...node,
      position: {
        x: centerX + Math.cos((index * 2 * Math.PI) / nodes.length) * 200,
        y: centerY + Math.sin((index * 2 * Math.PI) / nodes.length) * 200,
      },
    }));
    return { nodes: layoutedNodes, edges: [] };
  }
  
  return getLayoutedElements(nodes, edges, 'LR');
}
