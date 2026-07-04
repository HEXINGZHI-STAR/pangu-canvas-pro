import React, { useState, useEffect, useCallback } from 'react';
import { Sparkles, PenTool, Edit3, Shield, Palette, Play, RefreshCw, Download, Save, Plus, ChevronRight, BookOpen, Users, MapPin, Calendar, Brain, FileText, MessageCircle, Zap } from 'lucide-react';
import { useToast } from '../components/Toast';

const AGENTS = [
  { id: 'architect', name: '架构师', icon: Sparkles, color: '#4a9eff', desc: '设计三幕式结构、角色弧线、情节节奏', role: 'Master Story Planner', colorLight: 'rgba(74, 158, 255, 0.15)' },
  { id: 'scribe', name: '写作助手', icon: PenTool, color: '#4ade80', desc: '深POV写作、对话创作、感官描写', role: 'Prose Craftsman', colorLight: 'rgba(74, 222, 128, 0.15)' },
  { id: 'editor', name: '编辑', icon: Edit3, color: '#a78bfa', desc: '逐行编辑、节奏优化、对话打磨', role: 'Literary Editor', colorLight: 'rgba(167, 139, 250, 0.15)' },
  { id: 'guardian', name: '守护者', icon: Shield, color: '#f87171', desc: '角色一致性、时间线验证、逻辑检查', role: 'Continuity Guardian', colorLight: 'rgba(248, 113, 113, 0.15)' },
  { id: 'curator', name: '风格顾问', icon: Palette, color: '#e879f9', desc: '声音一致性、句式优化、节奏控制', role: 'Style Curator', colorLight: 'rgba(232, 121, 249, 0.15)' },
];

const GENRES = [
  { id: '玄幻/仙侠', name: '玄幻/仙侠' },
  { id: '历史/权谋', name: '历史/权谋' },
  { id: '悬疑/无限流', name: '悬疑/无限流' },
  { id: '都市', name: '都市' },
  { id: '科幻', name: '科幻' },
  { id: '治愈', name: '治愈' },
  { id: '通用', name: '通用' },
];

const PLATFORMS = [
  { id: 'qimao', name: '七猫' },
  { id: 'fanqie', name: '番茄' },
  { id: 'qidian', name: '起点' },
  { id: 'zhihu', name: '知乎盐选' },
  { id: 'jinjiang', name: '晋江' },
];

export default function ProjectPage() {
  const { toast } = useToast();
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [inputData, setInputData] = useState('');
  const [outputData, setOutputData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState('select');
  const [history, setHistory] = useState([]);
  const [genre, setGenre] = useState('玄幻/仙侠');
  const [platform, setPlatform] = useState('qimao');
  const [chapterCount, setChapterCount] = useState(10);
  const [targetWordCount, setTargetWordCount] = useState(80000);
  const [projectId, setProjectId] = useState('');
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [characters, setCharacters] = useState([]);
  const [locations, setLocations] = useState([]);
  const [chapters, setChapters] = useState([]);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = useCallback(async () => {
    try {
      const response = await fetch('/api/projects');
      if (response.ok) {
        const data = await response.json();
        setProjects(data);
      }
    } catch (error) {
      console.error('加载项目失败:', error);
    }
  }, []);

  const loadProjectDetails = useCallback(async (projectId) => {
    try {
      const [projectRes, charsRes, locsRes, chapsRes] = await Promise.all([
        fetch(`/api/projects/${projectId}`),
        fetch(`/api/projects/${projectId}/characters`),
        fetch(`/api/projects/${projectId}/locations`),
        fetch(`/api/projects/${projectId}/chapters`),
      ]);
      if (projectRes.ok) setSelectedProject(await projectRes.json());
      if (charsRes.ok) setCharacters(await charsRes.json());
      if (locsRes.ok) setLocations(await locsRes.json());
      if (chapsRes.ok) setChapters(await chapsRes.json());
      setProjectId(projectId);
    } catch (error) {
      console.error('加载项目详情失败:', error);
    }
  }, []);

  const handleCallAgent = useCallback(async () => {
    if (!selectedAgent || !inputData.trim()) return;
    setIsLoading(true);
    try {
      const requestData = {
        agent_type: selectedAgent.id,
        input_data: {
          input: inputData,
          genre,
          platform,
          chapter_count: chapterCount,
          target_word_count: targetWordCount,
          project_id: projectId,
          characters: characters.slice(0, 5).map(c => ({ name: c.name, description: c.description })),
          locations: locations.slice(0, 5).map(l => ({ name: l.name, description: l.description })),
        },
      };
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData),
      });
      if (response.ok) {
        const data = await response.json();
        setOutputData(data.result);
        setHistory(prev => [...prev.slice(-9), { agent: selectedAgent, result: data.result, time: new Date().toLocaleTimeString() }]);
        setCurrentStep('output');
        toast?.success(`${selectedAgent.name}调用成功`);
      } else {
        const err = await response.json();
        toast?.error(err.detail || '调用失败');
      }
    } catch (error) {
      console.error('Agent调用失败:', error);
      toast?.error('调用失败: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  }, [selectedAgent, inputData, genre, platform, chapterCount, targetWordCount, projectId, characters, locations, toast]);

  const handleInspiration = useCallback(async (type) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/inspiration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ style: type, keyword: inputData }),
      });
      if (response.ok) {
        const data = await response.json();
        setOutputData(data.result);
        setCurrentStep('output');
        toast?.success('灵感生成成功');
      }
    } catch (error) {
      toast?.error('灵感生成失败');
    } finally {
      setIsLoading(false);
    }
  }, [inputData, toast]);

  const handleContinue = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/continue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: inputData, style: '续写', max_length: 800 }),
      });
      if (response.ok) {
        const data = await response.json();
        setOutputData({ chapter_content: data.content });
        setCurrentStep('output');
        toast?.success('续写成功');
      }
    } catch (error) {
      toast?.error('续写失败');
    } finally {
      setIsLoading(false);
    }
  }, [inputData, toast]);

  const handleOutline = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/outline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: inputData, mode: 'full', chapter_count: chapterCount }),
      });
      if (response.ok) {
        const data = await response.json();
        setOutputData({ outline: data.content });
        setCurrentStep('output');
        toast?.success('大纲生成成功');
      }
    } catch (error) {
      toast?.error('大纲生成失败');
    } finally {
      setIsLoading(false);
    }
  }, [inputData, chapterCount, toast]);

  const handleGenerate = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: inputData, mode: 'chapter', temperature: 0.7, max_tokens: 2000 }),
      });
      if (response.ok) {
        const data = await response.json();
        setOutputData({ chapter_content: data.content });
        setCurrentStep('output');
        toast?.success('内容生成成功');
      }
    } catch (error) {
      toast?.error('内容生成失败');
    } finally {
      setIsLoading(false);
    }
  }, [inputData, toast]);

  const reset = () => {
    setSelectedAgent(null);
    setInputData('');
    setOutputData(null);
    setCurrentStep('select');
  };

  const copyToClipboard = () => {
    if (!outputData) return;
    const text = typeof outputData === 'string' ? outputData : 
                 outputData.chapter_content || outputData.outline || outputData.revised_content || 
                 JSON.stringify(outputData, null, 2);
    navigator.clipboard.writeText(text);
    toast?.success('已复制到剪贴板');
  };

  return (
    <div className="pangu-project-page">
      <div className="project-sidebar">
        <div className="sidebar-header">
          <h3><BookOpen size={18} /> 项目列表</h3>
          <button onClick={loadProjects} className="sidebar-refresh">
            <RefreshCw size={14} />
          </button>
        </div>
        <div className="project-list">
          {projects.map((project) => (
            <div
              key={project.id}
              className={`project-item ${selectedProject?.id === project.id ? 'project-item-active' : ''}`}
              onClick={() => loadProjectDetails(project.id)}
            >
              <div className="project-item-header">
                <span className="project-title">{project.name}</span>
                <span className="project-word-count">{project.currentWordCount || 0}字</span>
              </div>
              <div className="project-item-meta">
                <span>{project.genre || '未知题材'}</span>
                <span>{project.status}</span>
              </div>
            </div>
          ))}
        </div>

        {selectedProject && (
          <>
            <div className="sidebar-section">
              <h4><Users size={14} /> 角色 ({characters.length})</h4>
              <div className="mini-list">
                {characters.slice(0, 5).map((char) => (
                  <div key={char.id} className="mini-item">
                    <span className="mini-icon">👤</span>
                    <span className="mini-text">{char.name}</span>
                  </div>
                ))}
                {characters.length > 5 && <div className="mini-more">+{characters.length - 5}</div>}
              </div>
            </div>
            <div className="sidebar-section">
              <h4><MapPin size={14} /> 地点 ({locations.length})</h4>
              <div className="mini-list">
                {locations.slice(0, 5).map((loc) => (
                  <div key={loc.id} className="mini-item">
                    <span className="mini-icon">📍</span>
                    <span className="mini-text">{loc.name}</span>
                  </div>
                ))}
                {locations.length > 5 && <div className="mini-more">+{locations.length - 5}</div>}
              </div>
            </div>
            <div className="sidebar-section">
              <h4><Calendar size={14} /> 章节 ({chapters.length})</h4>
              <div className="mini-list">
                {chapters.slice(0, 5).map((ch) => (
                  <div key={ch.id} className="mini-item">
                    <span className="mini-icon">📖</span>
                    <span className="mini-text">{ch.title}</span>
                  </div>
                ))}
                {chapters.length > 5 && <div className="mini-more">+{chapters.length - 5}</div>}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="project-main">
        <div className="main-header">
          <h2><Brain size={24} /> 盘古AI创作台</h2>
          <div className="header-actions">
            <button onClick={reset} className="header-btn">
              <RefreshCw size={14} /> 重置
            </button>
          </div>
        </div>

        {currentStep === 'select' && (
          <div className="agent-selector">
            <div className="selector-intro">
              <h3>选择创作助手</h3>
              <p>根据你的创作需求，选择合适的AI助手来帮助你完成创作任务</p>
            </div>

            <div className="agent-grid">
              {AGENTS.map((agent) => (
                <div
                  key={agent.id}
                  className={`agent-card ${selectedAgent?.id === agent.id ? 'agent-card-selected' : ''}`}
                  onClick={() => { setSelectedAgent(agent); setCurrentStep('input'); }}
                >
                  <div className="agent-icon" style={{ backgroundColor: agent.colorLight }}>
                    <agent.icon size={28} style={{ color: agent.color }} />
                  </div>
                  <div className="agent-info">
                    <h4>{agent.name}</h4>
                    <p className="agent-desc">{agent.desc}</p>
                    <p className="agent-role">{agent.role}</p>
                  </div>
                  <ChevronRight size={20} />
                </div>
              ))}
            </div>

            <div className="quick-actions">
              <h4>快捷操作</h4>
              <div className="quick-grid">
                <button onClick={() => { setInputData(''); setCurrentStep('input'); }} className="quick-btn" title="构思">
                  <Sparkles size={20} />
                  <span>灵感构思</span>
                </button>
                <button onClick={() => { setInputData(''); setCurrentStep('input'); }} className="quick-btn" title="续写">
                  <Zap size={20} />
                  <span>AI续写</span>
                </button>
                <button onClick={() => { setInputData(''); setCurrentStep('input'); }} className="quick-btn" title="大纲">
                  <FileText size={20} />
                  <span>大纲生成</span>
                </button>
                <button onClick={() => { setInputData(''); setCurrentStep('input'); }} className="quick-btn" title="对话">
                  <MessageCircle size={20} />
                  <span>AI对话</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {currentStep === 'input' && (
          <div className="agent-workspace">
            <div className="workspace-header">
              <button onClick={() => setCurrentStep('select')} className="back-btn">
                ← 返回选择
              </button>
              {selectedAgent && (
                <div className="agent-badge" style={{ backgroundColor: selectedAgent.colorLight, borderColor: selectedAgent.color }}>
                  <selectedAgent.icon size={16} style={{ color: selectedAgent.color }} />
                  <span>{selectedAgent.name}</span>
                </div>
              )}
            </div>

            <div className="workspace-config">
              <div className="config-row">
                <div className="config-item">
                  <label>题材</label>
                  <select value={genre} onChange={(e) => setGenre(e.target.value)}>
                    {GENRES.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </div>
                <div className="config-item">
                  <label>平台</label>
                  <select value={platform} onChange={(e) => setPlatform(e.target.value)}>
                    {PLATFORMS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="config-item">
                  <label>章节数</label>
                  <input type="number" value={chapterCount} onChange={(e) => setChapterCount(Math.max(5, Math.min(20, parseInt(e.target.value) || 10)))} min={5} max={20} />
                </div>
                <div className="config-item">
                  <label>目标字数</label>
                  <input type="number" value={targetWordCount} onChange={(e) => setTargetWordCount(parseInt(e.target.value) || 80000)} />
                </div>
              </div>
            </div>

            <div className="workspace-input">
              <div className="input-label">
                <span>输入内容</span>
                {selectedAgent && <span className="input-hint">提示：{selectedAgent.desc}</span>}
              </div>
              <textarea
                value={inputData}
                onChange={(e) => setInputData(e.target.value)}
                placeholder={selectedAgent ? `请输入你的创作需求，${selectedAgent.name}将为你提供专业帮助...` : '请输入你的创作需求...'}
                className="input-textarea"
              />
            </div>

            <div className="workspace-actions">
              <button onClick={handleInspiration.bind(null, '构思')} className="action-btn action-btn-secondary">
                <Sparkles size={16} /> 灵感构思
              </button>
              <button onClick={handleInspiration.bind(null, '仿写')} className="action-btn action-btn-secondary">
                <PenTool size={16} /> 仿写
              </button>
              <button onClick={handleOutline} className="action-btn action-btn-secondary">
                <FileText size={16} /> 生成大纲
              </button>
              <button onClick={handleContinue} className="action-btn action-btn-secondary">
                <Zap size={16} /> 续写
              </button>
              <button onClick={handleGenerate} className="action-btn action-btn-secondary">
                <Play size={16} /> 生成内容
              </button>
              {selectedAgent && (
                <button onClick={handleCallAgent} disabled={isLoading || !inputData.trim()} className="action-btn action-btn-primary">
                  {isLoading ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <Play size={16} />
                  )}
                  调用{selectedAgent.name}
                </button>
              )}
            </div>
          </div>
        )}

        {currentStep === 'output' && outputData && (
          <div className="agent-output">
            <div className="output-header">
              <button onClick={() => setCurrentStep('input')} className="back-btn">
                ← 返回编辑
              </button>
              {selectedAgent && (
                <div className="agent-badge" style={{ backgroundColor: selectedAgent.colorLight, borderColor: selectedAgent.color }}>
                  <selectedAgent.icon size={16} style={{ color: selectedAgent.color }} />
                  <span>{selectedAgent.name} - 输出结果</span>
                </div>
              )}
              <div className="output-actions">
                <button onClick={copyToClipboard} className="output-btn">
                  <CopyIcon size={14} /> 复制
                </button>
                <button onClick={() => {
                  const text = typeof outputData === 'string' ? outputData : 
                               outputData.chapter_content || outputData.outline || outputData.revised_content || 
                               JSON.stringify(outputData, null, 2);
                  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `pangu_output_${new Date().toISOString().slice(0, 10)}.txt`;
                  a.click();
                  URL.revokeObjectURL(url);
                }} className="output-btn">
                  <Download size={14} /> 下载
                </button>
                <button onClick={() => {
                  const text = typeof outputData === 'string' ? outputData : 
                               outputData.chapter_content || outputData.outline || outputData.revised_content || 
                               JSON.stringify(outputData, null, 2);
                  setInputData(text);
                  setCurrentStep('input');
                }} className="output-btn">
                  <Edit3 size={14} /> 编辑
                </button>
              </div>
            </div>

            <div className="output-content">
              {typeof outputData === 'string' ? (
                <div className="output-text">{outputData}</div>
              ) : outputData.chapter_content ? (
                <div className="output-text">{outputData.chapter_content}</div>
              ) : outputData.outline ? (
                <div className="output-text">{outputData.outline}</div>
              ) : outputData.revised_content ? (
                <div className="output-text">{outputData.revised_content}</div>
              ) : outputData.title ? (
                <div className="output-card">
                  <h3>{outputData.title}</h3>
                  <p className="output-description">{outputData.description}</p>
                  {outputData.outline && (
                    <div className="output-outline">
                      <h4>大纲</h4>
                      {outputData.outline.map((item, idx) => (
                        <div key={idx} className="outline-item">
                          <ChevronRight size={14} />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : outputData.acts ? (
                <div className="output-structure">
                  <h3>{outputData.title}</h3>
                  <p className="output-logline">{outputData.logline}</p>
                  <div className="structure-section">
                    <h4>三幕式结构</h4>
                    {outputData.acts.map((act) => (
                      <div key={act.act_number} className="act-card">
                        <h5>第{act.act_number}幕：{act.name}</h5>
                        <p>章节：{act.chapters.join(', ')}</p>
                        {act.key_beats && (
                          <div className="beats">
                            {act.key_beats.map((beat, idx) => (
                              <div key={idx} className="beat-item">
                                <span className="beat-name">{beat.beat_name}</span>
                                <span className="beat-desc">{beat.description}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  {outputData.characters && (
                    <div className="structure-section">
                      <h4>角色设定</h4>
                      {outputData.characters.map((char, idx) => (
                        <div key={idx} className="char-card">
                          <h5>{char.name} ({char.role})</h5>
                          <p><strong>弧线：</strong>{char.arc}</p>
                          <p><strong>动机：</strong>{char.core_motivation}</p>
                          <p><strong>缺陷：</strong>{char.flaw}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <pre className="output-json">{JSON.stringify(outputData, null, 2)}</pre>
              )}
            </div>

            {outputData.analysis && (
              <div className="output-analysis">
                <h4>分析报告</h4>
                <div className="analysis-grid">
                  {outputData.analysis.issues_found && (
                    <div className="analysis-item">
                      <h5>问题发现</h5>
                      <ul>{outputData.analysis.issues_found.map((issue, idx) => <li key={idx}>{issue}</li>)}</ul>
                    </div>
                  )}
                  {outputData.analysis.improvements && (
                    <div className="analysis-item">
                      <h5>改进建议</h5>
                      <ul>{outputData.analysis.improvements.map((imp, idx) => <li key={idx}>{imp}</li>)}</ul>
                    </div>
                  )}
                  {outputData.analysis.quality_score_before !== undefined && (
                    <div className="analysis-item">
                      <h5>质量评分</h5>
                      <p>修改前：{outputData.analysis.quality_score_before}</p>
                      <p>修改后：{outputData.analysis.quality_score_after}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {outputData.style_analysis && (
              <div className="output-analysis">
                <h4>风格分析</h4>
                <div className="analysis-grid">
                  <div className="analysis-item">
                    <h5>风格指标</h5>
                    <p>平均句长：{outputData.style_analysis.avg_sentence_length}字</p>
                    <p>词汇级别：{outputData.style_analysis.vocabulary_level}</p>
                    <p>一致性评分：{outputData.style_analysis.consistency_score}</p>
                    <p>题材契合度：{outputData.style_analysis.genre_adherence}</p>
                  </div>
                </div>
              </div>
            )}

            {outputData.polished_content && (
              <div className="output-polished">
                <h4>润色结果</h4>
                <div className="output-text">{outputData.polished_content}</div>
              </div>
            )}
          </div>
        )}

        {history.length > 0 && (
          <div className="history-panel">
            <h4>历史记录</h4>
            <div className="history-list">
              {history.map((item, idx) => (
                <div key={idx} className="history-item" onClick={() => { setOutputData(item.result); setSelectedAgent(item.agent); setCurrentStep('output'); }}>
                  <item.agent.icon size={16} style={{ color: item.agent.color }} />
                  <span>{item.agent.name}</span>
                  <span className="history-time">{item.time}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <style>{`
        .pangu-project-page {
          display: flex;
          height: calc(100vh - 60px);
          gap: 16px;
          padding: 16px;
        }

        .project-sidebar {
          width: 280px;
          background: var(--color-background-secondary);
          border-radius: 12px;
          padding: 16px;
          overflow-y: auto;
        }

        .sidebar-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .sidebar-header h3 {
          font-size: 14px;
          font-weight: 600;
          color: var(--color-text-primary);
        }

        .sidebar-refresh {
          background: var(--color-background-tertiary);
          border: none;
          border-radius: 6px;
          padding: 6px;
          cursor: pointer;
          color: var(--color-text-secondary);
        }

        .project-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-bottom: 16px;
        }

        .project-item {
          background: var(--color-background-tertiary);
          border-radius: 8px;
          padding: 12px;
          cursor: pointer;
          border: 2px solid transparent;
          transition: all 0.2s;
        }

        .project-item:hover {
          border-color: var(--color-border-info);
        }

        .project-item-active {
          border-color: var(--color-border-info);
          background: var(--color-background-info);
        }

        .project-item-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 4px;
        }

        .project-title {
          font-weight: 600;
          font-size: 13px;
          color: var(--color-text-primary);
        }

        .project-word-count {
          font-size: 11px;
          color: var(--color-text-tertiary);
        }

        .project-item-meta {
          display: flex;
          gap: 8px;
        }

        .project-item-meta span {
          font-size: 11px;
          color: var(--color-text-secondary);
          background: var(--color-background);
          padding: 2px 6px;
          border-radius: 4px;
        }

        .sidebar-section {
          margin-bottom: 16px;
        }

        .sidebar-section h4 {
          font-size: 12px;
          font-weight: 600;
          color: var(--color-text-secondary);
          margin-bottom: 8px;
        }

        .mini-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .mini-item {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          color: var(--color-text-primary);
          padding: 4px 8px;
          border-radius: 4px;
          background: var(--color-background-tertiary);
        }

        .mini-icon {
          font-size: 10px;
        }

        .mini-text {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .mini-more {
          font-size: 11px;
          color: var(--color-text-tertiary);
          text-align: center;
          padding: 4px;
        }

        .project-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .main-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .main-header h2 {
          font-size: 20px;
          font-weight: 700;
          color: var(--color-text-primary);
        }

        .header-btn {
          background: var(--color-background-secondary);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: 8px 16px;
          font-size: 13px;
          cursor: pointer;
          color: var(--color-text-primary);
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .agent-selector {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .selector-intro {
          text-align: center;
        }

        .selector-intro h3 {
          font-size: 18px;
          font-weight: 600;
          color: var(--color-text-primary);
          margin-bottom: 8px;
        }

        .selector-intro p {
          font-size: 14px;
          color: var(--color-text-secondary);
        }

        .agent-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 16px;
        }

        .agent-card {
          background: var(--color-background-secondary);
          border: 2px solid var(--color-border);
          border-radius: 12px;
          padding: 20px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 16px;
          transition: all 0.2s;
        }

        .agent-card:hover {
          border-color: var(--color-border-info);
        }

        .agent-card-selected {
          border-color: var(--color-border-info);
          background: var(--color-background-info);
        }

        .agent-icon {
          width: 56px;
          height: 56px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .agent-info h4 {
          font-size: 16px;
          font-weight: 600;
          color: var(--color-text-primary);
          margin-bottom: 4px;
        }

        .agent-desc {
          font-size: 13px;
          color: var(--color-text-secondary);
          margin-bottom: 4px;
        }

        .agent-role {
          font-size: 11px;
          color: var(--color-text-tertiary);
        }

        .quick-actions h4 {
          font-size: 14px;
          font-weight: 600;
          color: var(--color-text-primary);
          margin-bottom: 12px;
        }

        .quick-grid {
          display: flex;
          gap: 12px;
        }

        .quick-btn {
          flex: 1;
          background: var(--color-background-secondary);
          border: 1px solid var(--color-border);
          border-radius: 10px;
          padding: 16px;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          color: var(--color-text-primary);
          font-size: 13px;
          transition: all 0.2s;
        }

        .quick-btn:hover {
          border-color: var(--color-border-info);
        }

        .agent-workspace {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .workspace-header {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .back-btn {
          background: none;
          border: none;
          color: var(--color-text-info);
          font-size: 14px;
          cursor: pointer;
          padding: 8px 0;
        }

        .agent-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 12px;
          border-radius: 20px;
          border: 1px solid;
          font-size: 13px;
          color: var(--color-text-primary);
        }

        .workspace-config {
          background: var(--color-background-secondary);
          border-radius: 12px;
          padding: 16px;
        }

        .config-row {
          display: flex;
          gap: 16px;
        }

        .config-item {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .config-item label {
          font-size: 12px;
          color: var(--color-text-secondary);
        }

        .config-item select, .config-item input {
          background: var(--color-background-tertiary);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: 8px 12px;
          font-size: 13px;
          color: var(--color-text-primary);
          min-width: 120px;
        }

        .workspace-input {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .input-label {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .input-label span {
          font-size: 14px;
          font-weight: 600;
          color: var(--color-text-primary);
        }

        .input-hint {
          font-size: 12px;
          color: var(--color-text-tertiary);
          font-weight: 400;
        }

        .input-textarea {
          flex: 1;
          background: var(--color-background-secondary);
          border: 1px solid var(--color-border);
          border-radius: 12px;
          padding: 16px;
          font-size: 14px;
          color: var(--color-text-primary);
          resize: none;
          font-family: inherit;
          line-height: 1.6;
        }

        .workspace-actions {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }

        .action-btn {
          padding: 10px 20px;
          border-radius: 10px;
          font-size: 14px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          transition: all 0.2s;
        }

        .action-btn-secondary {
          background: var(--color-background-secondary);
          border: 1px solid var(--color-border);
          color: var(--color-text-primary);
        }

        .action-btn-secondary:hover {
          border-color: var(--color-border-info);
        }

        .action-btn-primary {
          background: var(--color-accent);
          border: none;
          color: white;
        }

        .action-btn-primary:hover:not(:disabled) {
          opacity: 0.9;
        }

        .action-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .agent-output {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .output-header {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .output-actions {
          display: flex;
          gap: 8px;
          margin-left: auto;
        }

        .output-btn {
          background: var(--color-background-secondary);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: 8px 12px;
          font-size: 12px;
          cursor: pointer;
          color: var(--color-text-primary);
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .output-content {
          flex: 1;
          background: var(--color-background-secondary);
          border-radius: 12px;
          padding: 20px;
          overflow-y: auto;
        }

        .output-text {
          font-size: 14px;
          line-height: 1.8;
          color: var(--color-text-primary);
          white-space: pre-wrap;
        }

        .output-card {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .output-card h3 {
          font-size: 20px;
          font-weight: 700;
          color: var(--color-text-primary);
        }

        .output-description {
          font-size: 14px;
          color: var(--color-text-secondary);
          line-height: 1.6;
        }

        .output-outline {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .output-outline h4 {
          font-size: 14px;
          font-weight: 600;
          color: var(--color-text-primary);
        }

        .outline-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          color: var(--color-text-primary);
        }

        .output-structure {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .output-structure h3 {
          font-size: 20px;
          font-weight: 700;
          color: var(--color-text-primary);
        }

        .output-logline {
          font-size: 14px;
          color: var(--color-text-secondary);
          font-style: italic;
        }

        .structure-section h4 {
          font-size: 16px;
          font-weight: 600;
          color: var(--color-text-primary);
          margin-bottom: 12px;
        }

        .act-card {
          background: var(--color-background-tertiary);
          border-radius: 10px;
          padding: 16px;
          margin-bottom: 12px;
        }

        .act-card h5 {
          font-size: 14px;
          font-weight: 600;
          color: var(--color-text-primary);
          margin-bottom: 8px;
        }

        .act-card p {
          font-size: 13px;
          color: var(--color-text-secondary);
          margin-bottom: 8px;
        }

        .beats {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .beat-item {
          display: flex;
          gap: 8px;
          font-size: 13px;
        }

        .beat-name {
          font-weight: 600;
          color: var(--color-text-info);
          min-width: 100px;
        }

        .beat-desc {
          color: var(--color-text-primary);
        }

        .char-card {
          background: var(--color-background-tertiary);
          border-radius: 10px;
          padding: 14px;
          margin-bottom: 10px;
        }

        .char-card h5 {
          font-size: 14px;
          font-weight: 600;
          color: var(--color-text-primary);
          margin-bottom: 6px;
        }

        .char-card p {
          font-size: 13px;
          color: var(--color-text-secondary);
          margin-bottom: 4px;
        }

        .output-json {
          font-size: 12px;
          color: var(--color-text-primary);
          white-space: pre-wrap;
          word-break: break-all;
        }

        .output-analysis {
          background: var(--color-background-secondary);
          border-radius: 12px;
          padding: 16px;
        }

        .output-analysis h4 {
          font-size: 14px;
          font-weight: 600;
          color: var(--color-text-primary);
          margin-bottom: 12px;
        }

        .analysis-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }

        .analysis-item {
          background: var(--color-background-tertiary);
          border-radius: 8px;
          padding: 12px;
        }

        .analysis-item h5 {
          font-size: 13px;
          font-weight: 600;
          color: var(--color-text-primary);
          margin-bottom: 8px;
        }

        .analysis-item ul {
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .analysis-item li {
          font-size: 12px;
          color: var(--color-text-secondary);
          margin-bottom: 4px;
        }

        .analysis-item p {
          font-size: 12px;
          color: var(--color-text-secondary);
          margin-bottom: 4px;
        }

        .output-polished {
          background: var(--color-background-secondary);
          border-radius: 12px;
          padding: 16px;
        }

        .output-polished h4 {
          font-size: 14px;
          font-weight: 600;
          color: var(--color-text-primary);
          margin-bottom: 12px;
        }

        .history-panel {
          background: var(--color-background-secondary);
          border-radius: 12px;
          padding: 16px;
        }

        .history-panel h4 {
          font-size: 13px;
          font-weight: 600;
          color: var(--color-text-secondary);
          margin-bottom: 12px;
        }

        .history-list {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .history-item {
          background: var(--color-background-tertiary);
          border-radius: 8px;
          padding: 8px 12px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: var(--color-text-primary);
        }

        .history-time {
          color: var(--color-text-tertiary);
        }

        .animate-spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

function CopyIcon({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
    </svg>
  );
}