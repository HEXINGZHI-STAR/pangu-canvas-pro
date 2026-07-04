import React, { useState, useCallback } from 'react';
import { BookOpen, Sparkles, PenTool, Edit3, Shield, Palette, ChevronRight, Play, RotateCcw, Download, Save, Loader2, CheckCircle, AlertTriangle } from 'lucide-react';
const AGENTS = [
 { id: 'architect', name: '架构师', icon: Sparkles, color: '#4a9eff', desc: '设计三幕式结构、角色弧线、情节节奏', role: 'Master Story Planner' },
 { id: 'scribe', name: '写作助手', icon: PenTool, color: '#4ade80', desc: '深POV写作、对话创作、感官描写', role: 'Prose Craftsman' },
 { id: 'editor', name: '编辑', icon: Edit3, color: '#a78bfa', desc: '逐行编辑、节奏优化、对话打磨', role: 'Literary Editor' },
 { id: 'guardian', name: '守护者', icon: Shield, color: '#f87171', desc: '角色一致性、时间线验证、逻辑检查', role: 'Continuity Guardian' },
 { id: 'curator', name: '风格顾问', icon: Palette, color: '#e879f9', desc: '声音一致性、句式优化、节奏控制', role: 'Style Curator' },
];
const GENRES = [
 { id: 'xuanhuan', name: '玄幻/仙侠', desc: '修炼、境界、法宝' },
 { id: 'xianxia', name: '修仙', desc: '金丹、元婴、飞升' },
 { id: 'history', name: '历史/权谋', desc: '朝堂、战争、谋略' },
 { id: 'urban', name: '都市', desc: '日常、商战、异能' },
 { id: 'sci-fi', name: '科幻', desc: '星际、AI、未来' },
 { id: 'mystery', name: '悬疑/无限流', desc: '解谜、恐怖、轮回' },
 { id: 'healing', name: '治愈', desc: '温暖、日常、成长' },
];
const PLATFORMS = [
 { id: 'qimao', name: '七猫', rule: '爽感>悬念>情感，章末强钩子' },
 { id: 'fanqie', name: '番茄', rule: '300字出冲突，800字一爽点' },
 { id: 'qidian', name: '起点', rule: '设定严谨，逻辑自洽' },
 { id: 'zhihu', name: '知乎', rule: '克制留白，心理恐怖' },
 { id: 'jinjiang', name: '晋江', rule: '细腻五感，情感渗透' },
];
export default function AgentDashboard({ projectId }) {
 const [selectedAgent, setSelectedAgent] = useState(null);
 const [currentStep, setCurrentStep] = useState('input');
 const [inputData, setInputData] = useState('');
 const [genre, setGenre] = useState('xuanhuan');
 const [platform, setPlatform] = useState('qimao');
 const [chapterCount, setChapterCount] = useState(20);
 const [targetWordCount, setTargetWordCount] = useState(100000);
 const [outputData, setOutputData] = useState(null);
 const [isLoading, setIsLoading] = useState(false);
 const [history, setHistory] = useState([]);
 const handleCallAgent = useCallback(async () => {
 if (!selectedAgent || !inputData.trim())
 return;
 setIsLoading(true);
 try {
 const response = await fetch('/api/agent', {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({
   message: inputData,
   agent_type: selectedAgent.id,
   genre: genre,
   platform: platform,
   chapter_count: chapterCount,
   target_words: targetWordCount,
   context: { project_id: projectId },
 }),
 });
 if (response.ok) {
 const data = await response.json();
 const result = data.data || { raw_content: data.content };
 setOutputData(result);
 setHistory(prev => [...prev.slice(-9), { agent: selectedAgent, result: result, time: new Date().toLocaleTimeString() }]);
 setCurrentStep('output');
 }
 }
 catch (error) {
 console.error('Agent调用失败:', error);
 }
 finally {
 setIsLoading(false);
 }
 }, [selectedAgent, inputData, genre, platform, chapterCount, targetWordCount, projectId]);
 const handleReset = () => {
 setSelectedAgent(null);
 setCurrentStep('input');
 setInputData('');
 setOutputData(null);
 };
 const handleUseResult = () => {
 if (outputData?.chapter_content) {
 setInputData(outputData.chapter_content);
 }
 else if (outputData?.revised_content) {
 setInputData(outputData.revised_content);
 }
 else if (outputData?.polished_content) {
 setInputData(outputData.polished_content);
 }
 setCurrentStep('input');
 };
 const handleSaveContent = async () => {
 if (!projectId || !inputData.trim())
 return;
 try {
 await fetch(`/api/projects/${projectId}/chapters`, {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({ title: '新章节' }),
 });
 }
 catch (error) {
 console.error('保存失败:', error);
 }
 };
 return (<div className="agent-dashboard">
 {/* Header */}
 <div className="agent-header">
 <div className="agent-header-left">
 <BookOpen size={28} className="agent-logo-icon"/>
 <div>
 <h1>盘古AI创作工作室</h1>
 <p>5大AI创作Agent，全流程辅助写作</p>
 </div>
 </div>
 <div className="agent-header-right">
 <button className="agent-btn agent-btn-outline" onClick={handleReset}>
 <RotateCcw size={18}/>
 <span>重置</span>
 </button>
 <button className="agent-btn agent-btn-primary" onClick={handleSaveContent} disabled={!projectId || !inputData.trim()}>
 <Save size={18}/>
 <span>保存</span>
 </button>
 </div>
 </div>

 {/* Agent Selection */}
 {!selectedAgent && (<div className="agent-section">
 <h2>选择创作Agent</h2>
 <div className="agent-grid">
 {AGENTS.map((agent) => (<div key={agent.id} className="agent-card" onClick={() => setSelectedAgent(agent)}>
 <div className="agent-card-icon" style={{ background: `${agent.color}20`, color: agent.color }}>
 <agent.icon size={24}/>
 </div>
 <div className="agent-card-info">
 <h3>{agent.name}</h3>
 <p className="agent-card-role">{agent.role}</p>
 <p className="agent-card-desc">{agent.desc}</p>
 </div>
 <ChevronRight size={18} className="agent-card-arrow"/>
 </div>))}
 </div>
 </div>)}

 {/* Workspace */}
 {selectedAgent && (<div className="agent-workspace">
 {/* Agent Header */}
 <div className="agent-workspace-header">
 <button className="agent-back-btn" onClick={() => setSelectedAgent(null)}>
 ← 返回选择
 </button>
 <div className="agent-workspace-title">
 <div className="agent-workspace-icon" style={{ background: `${selectedAgent.color}20`, color: selectedAgent.color }}>
 <selectedAgent.icon size={20}/>
 </div>
 <div>
 <h3>{selectedAgent.name}</h3>
 <p>{selectedAgent.desc}</p>
 </div>
 </div>
 </div>

 {/* Settings */}
 {currentStep === 'input' && (<div className="agent-settings">
 <div className="agent-setting-group">
 <label>小说题材</label>
 <div className="agent-setting-options">
 {GENRES.map((g) => (<button key={g.id} className={`agent-setting-option ${genre === g.id ? 'agent-setting-option-active' : ''}`} onClick={() => setGenre(g.id)}>
 {g.name}
 </button>))}
 </div>
 </div>
 <div className="agent-setting-group">
 <label>发布平台</label>
 <div className="agent-setting-options">
 {PLATFORMS.map((p) => (<button key={p.id} className={`agent-setting-option ${platform === p.id ? 'agent-setting-option-active' : ''}`} onClick={() => setPlatform(p.id)}>
 {p.name}
 </button>))}
 </div>
 </div>
 <div className="agent-setting-group agent-setting-row">
 <div className="agent-setting-row-item">
 <label>预计章节数</label>
 <div className="agent-setting-number">
 <button onClick={() => setChapterCount(Math.max(1, chapterCount - 5))}>−</button>
 <span>{chapterCount}</span>
 <button onClick={() => setChapterCount(chapterCount + 5)}>+</button>
 </div>
 </div>
 <div className="agent-setting-row-item">
 <label>目标字数</label>
 <div className="agent-setting-number">
 <button onClick={() => setTargetWordCount(Math.max(10000, targetWordCount - 10000))}>−</button>
 <span>{(targetWordCount / 10000).toFixed(0)}万</span>
 <button onClick={() => setTargetWordCount(targetWordCount + 10000)}>+</button>
 </div>
 </div>
 </div>
 </div>)}

 {/* Input Area */}
 {(currentStep === 'input' || currentStep === 'output') && (<div className="agent-input-section">
 <div className="agent-input-header">
 <h4>{currentStep === 'input' ? '输入创作需求' : '修改输入内容'}</h4>
 <span className="agent-input-count">{inputData.length} 字</span>
 </div>
 <textarea className="agent-textarea" placeholder={selectedAgent.id === 'architect'
 ? '请输入故事创意或关键词，例如：一个穿越到修仙世界的程序员，从底层开始修炼，最终成为一代仙尊...'
 : selectedAgent.id === 'scribe'
 ? '请粘贴大纲或章节设定，让我来为你写作...'
 : selectedAgent.id === 'editor'
 ? '请粘贴需要编辑的章节内容...'
 : selectedAgent.id === 'guardian'
 ? '请粘贴需要检查的章节内容...'
 : '请粘贴需要润色的章节内容...'} value={inputData} onChange={(e) => setInputData(e.target.value)}/>
 </div>)}

 {/* Action Bar */}
 {currentStep === 'input' && (<div className="agent-action-bar">
 <button className="agent-btn agent-btn-primary agent-btn-large" onClick={handleCallAgent} disabled={isLoading || !inputData.trim()}>
 {isLoading ? (<>
 <Loader2 size={18} className="agent-spinner"/>
 <span>正在生成...</span>
 </>) : (<>
 <Play size={18}/>
 <span>开始创作</span>
 </>)}
 </button>
 </div>)}

 {/* Output Area */}
 {currentStep === 'output' && outputData && (<div className="agent-output-section">
 <div className="agent-output-header">
 <h4>创作结果</h4>
 <div className="agent-output-actions">
 <button className="agent-btn agent-btn-outline" onClick={handleUseResult}>
 <Edit3 size={16}/>
 <span>编辑结果</span>
 </button>
 <button className="agent-btn agent-btn-primary" onClick={handleSaveContent}>
 <Download size={16}/>
 <span>保存章节</span>
 </button>
 </div>
 </div>

 {/* Result Display */}
 {outputData.title && (<div className="agent-output-card">
 <h5 className="agent-output-card-title">{outputData.title}</h5>
 {outputData.genre && (<div className="agent-output-card-meta">
 <span className="agent-output-tag">题材: {outputData.genre}</span>
 <span className="agent-output-tag">章节: {outputData.estimated_chapters}</span>
 <span className="agent-output-tag">字数: {outputData.target_word_count}</span>
 </div>)}
 {outputData.acts && (<div className="agent-output-acts">
 <h6>三幕式结构</h6>
 {outputData.acts.map((act) => (<div key={act.act_number} className="agent-output-act">
 <div className="agent-output-act-header">
 <span className="agent-output-act-number">Act {act.act_number}</span>
 <span className="agent-output-act-name">{act.name}</span>
 </div>
 <div className="agent-output-act-beats">
 {act.key_beats?.map((beat, idx) => (<span key={idx} className="agent-output-beat">{beat}</span>))}
 </div>
 </div>))}
 </div>)}
 {outputData.characters && (<div className="agent-output-characters">
 <h6>角色设定</h6>
 {outputData.characters.map((char, idx) => (<div key={idx} className="agent-output-character">
 <span className="agent-output-character-name">{char.name}</span>
 <span className="agent-output-character-arc">{char.arc}</span>
 </div>))}
 </div>)}
 </div>)}

 {outputData.chapter_content && (<div className="agent-output-card">
 <h5 className="agent-output-card-title">章节正文</h5>
 <div className="agent-output-content">
 {outputData.chapter_content.split('\n').map((para, idx) => para.trim() ? (<p key={idx}>{para}</p>) : null)}
 </div>
 <div className="agent-output-card-meta">
 <span className="agent-output-tag">字数: {outputData.word_count}</span>
 <span className="agent-output-tag">视角: {outputData.pov_character}</span>
 <span className="agent-output-tag">情感: {outputData.emotional_beat}</span>
 </div>
 </div>)}

 {outputData.revised_content && (<div className="agent-output-card">
 <h5 className="agent-output-card-title">编辑结果</h5>
 <div className="agent-output-content">
 {outputData.revised_content.split('\n').map((para, idx) => para.trim() ? (<p key={idx}>{para}</p>) : null)}
 </div>
 {outputData.analysis && (<div className="agent-output-analysis">
 <h6>编辑分析</h6>
 <div className="agent-output-analysis-score">
 <span>质量评分: {outputData.analysis.quality_score}/10</span>
 </div>
 {outputData.analysis.issues_found?.length > 0 && (<div className="agent-output-analysis-section">
 <span className="agent-output-analysis-label">问题发现:</span>
 <ul>
 {outputData.analysis.issues_found.map((issue, idx) => (<li key={idx}>{issue}</li>))}
 </ul>
 </div>)}
 {outputData.analysis.improvements?.length > 0 && (<div className="agent-output-analysis-section">
 <span className="agent-output-analysis-label">改进建议:</span>
 <ul>
 {outputData.analysis.improvements.map((imp, idx) => (<li key={idx}>{imp}</li>))}
 </ul>
 </div>)}
 </div>)}
 </div>)}

 {outputData.status && (<div className="agent-output-card">
 <h5 className="agent-output-card-title">一致性检查报告</h5>
 <div className={`agent-output-status ${outputData.status.toLowerCase()}`}>
 {outputData.status === 'PASS' ? (<CheckCircle size={24}/>) : (<AlertTriangle size={24}/>)}
 <span>{outputData.status}</span>
 </div>
 {outputData.critical_issues?.length > 0 && (<div className="agent-output-critical">
 <h6>严重问题</h6>
 <ul>
 {outputData.critical_issues.map((issue, idx) => (<li key={idx}>{issue}</li>))}
 </ul>
 </div>)}
 {outputData.warnings?.length > 0 && (<div className="agent-output-warnings">
 <h6>警告</h6>
 <ul>
 {outputData.warnings.map((warning, idx) => (<li key={idx}>{warning}</li>))}
 </ul>
 </div>)}
 {outputData.new_facts?.length > 0 && (<div className="agent-output-facts">
 <h6>新建立设定</h6>
 <ul>
 {outputData.new_facts.map((fact, idx) => (<li key={idx}>{fact}</li>))}
 </ul>
 </div>)}
 {outputData.suggested_fixes?.length > 0 && (<div className="agent-output-fixes">
 <h6>建议修复</h6>
 <ul>
 {outputData.suggested_fixes.map((fix, idx) => (<li key={idx}>{fix}</li>))}
 </ul>
 </div>)}
 </div>)}

 {outputData.style_analysis && (<div className="agent-output-card">
 <h5 className="agent-output-card-title">风格分析报告</h5>
 <div className="agent-output-style-metrics">
 <div className="agent-output-style-metric">
 <span className="agent-output-style-label">平均句长</span>
 <span className="agent-output-style-value">{outputData.style_analysis.avg_sentence_length}字</span>
 </div>
 <div className="agent-output-style-metric">
 <span className="agent-output-style-label">词汇等级</span>
 <span className="agent-output-style-value">{outputData.style_analysis.vocabulary_level}</span>
 </div>
 <div className="agent-output-style-metric">
 <span className="agent-output-style-label">一致性</span>
 <span className="agent-output-style-value">{outputData.style_analysis.consistency_score}/10</span>
 </div>
 <div className="agent-output-style-metric">
 <span className="agent-output-style-label">题材匹配</span>
 <span className="agent-output-style-value">{outputData.style_analysis.genre_adherence}/10</span>
 </div>
 </div>
 {outputData.polished_content && (<div className="agent-output-polished">
 <h6>润色后内容</h6>
 <div className="agent-output-content">
 {outputData.polished_content.split('\n').map((para, idx) => para.trim() ? (<p key={idx}>{para}</p>) : null)}
 </div>
 </div>)}
 {outputData.drift_detected?.length > 0 && (<div className="agent-output-drift">
 <h6>风格偏移检测</h6>
 <ul>
 {outputData.drift_detected.map((drift, idx) => (<li key={idx}>{drift}</li>))}
 </ul>
 </div>)}
 </div>)}

 {outputData.raw_content && (<div className="agent-output-card">
 <h5 className="agent-output-card-title">原始输出</h5>
 <div className="agent-output-content">
 {outputData.raw_content.split('\n').map((para, idx) => para.trim() ? (<p key={idx}>{para}</p>) : null)}
 </div>
 </div>)}
 </div>)}

 {/* History */}
 {history.length > 0 && (<div className="agent-history">
 <h4>创作历史</h4>
 <div className="agent-history-list">
 {history.map((item, idx) => (<div key={idx} className="agent-history-item" onClick={() => setOutputData(item.result)}>
 <div className="agent-history-icon" style={{ background: `${item.agent.color}20`, color: item.agent.color }}>
 <item.agent.icon size={16}/>
 </div>
 <div className="agent-history-info">
 <span className="agent-history-agent">{item.agent.name}</span>
 <span className="agent-history-time">{item.time}</span>
 </div>
 </div>))}
 </div>
 </div>)}
 </div>)}

 {/* CSS */}
 <style>{`
 .agent-dashboard {
 min-height: 100vh;
 background: linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #16213e 100%);
 padding: 20px;
 }
 
 .agent-header {
 display: flex;
 justify-content: space-between;
 align-items: center;
 margin-bottom: 30px;
 padding: 20px 30px;
 background: rgba(255,255,255,0.05);
 border-radius: 16px;
 }
 
 .agent-header-left {
 display: flex;
 align-items: center;
 gap: 16px;
 }
 
 .agent-logo-icon {
 color: #8b5cf6;
 }
 
 .agent-header-left h1 {
 color: #fff;
 font-size: 1.5rem;
 margin: 0;
 }
 
 .agent-header-left p {
 color: #9ca3af;
 font-size: 0.9rem;
 margin: 4px 0 0;
 }
 
 .agent-header-right {
 display: flex;
 gap: 12px;
 }
 
 .agent-btn {
 display: inline-flex;
 align-items: center;
 gap: 8px;
 padding: 10px 20px;
 border-radius: 10px;
 font-size: 0.9rem;
 font-weight: 600;
 cursor: pointer;
 transition: all 0.3s;
 border: none;
 }
 
 .agent-btn-primary {
 background: linear-gradient(135deg, #8b5cf6, #6366f1);
 color: white;
 }
 
 .agent-btn-primary:hover {
 transform: translateY(-2px);
 box-shadow: 0 4px 15px rgba(139,92,246,0.4);
 }
 
 .agent-btn-primary:disabled {
 opacity: 0.5;
 cursor: not-allowed;
 }
 
 .agent-btn-outline {
 background: transparent;
 color: white;
 border: 1px solid rgba(255,255,255,0.2);
 }
 
 .agent-btn-outline:hover {
 background: rgba(255,255,255,0.1);
 }
 
 .agent-btn-large {
 padding: 14px 32px;
 font-size: 1rem;
 }
 
 .agent-section h2 {
 color: #fff;
 font-size: 1.3rem;
 margin-bottom: 20px;
 }
 
 .agent-grid {
 display: grid;
 grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
 gap: 16px;
 }
 
 .agent-card {
 display: flex;
 align-items: center;
 gap: 16px;
 background: rgba(255,255,255,0.05);
 border-radius: 16px;
 padding: 20px;
 cursor: pointer;
 transition: all 0.3s;
 border: 1px solid transparent;
 }
 
 .agent-card:hover {
 background: rgba(255,255,255,0.08);
 border-color: rgba(139,92,246,0.3);
 transform: translateX(4px);
 }
 
 .agent-card-icon {
 width: 50px;
 height: 50px;
 border-radius: 12px;
 display: flex;
 align-items: center;
 justify-content: center;
 flex-shrink: 0;
 }
 
 .agent-card-info {
 flex: 1;
 min-width: 0;
 }
 
 .agent-card-info h3 {
 color: #fff;
 font-size: 1.1rem;
 margin: 0 0 4px;
 }
 
 .agent-card-role {
 color: #8b5cf6;
 font-size: 0.8rem;
 margin: 0 0 6px;
 }
 
 .agent-card-desc {
 color: #9ca3af;
 font-size: 0.85rem;
 margin: 0;
 white-space: nowrap;
 overflow: hidden;
 text-overflow: ellipsis;
 }
 
 .agent-card-arrow {
 color: #6b7280;
 flex-shrink: 0;
 }
 
 .agent-workspace {
 background: rgba(255,255,255,0.03);
 border-radius: 16px;
 overflow: hidden;
 }
 
 .agent-workspace-header {
 display: flex;
 align-items: center;
 gap: 16px;
 padding: 20px 24px;
 background: rgba(255,255,255,0.05);
 border-bottom: 1px solid rgba(255,255,255,0.1);
 }
 
 .agent-back-btn {
 background: transparent;
 border: none;
 color: #8b5cf6;
 font-size: 0.9rem;
 cursor: pointer;
 padding: 8px 0;
 }
 
 .agent-back-btn:hover {
 text-decoration: underline;
 }
 
 .agent-workspace-title {
 display: flex;
 align-items: center;
 gap: 12px;
 }
 
 .agent-workspace-icon {
 width: 40px;
 height: 40px;
 border-radius: 10px;
 display: flex;
 align-items: center;
 justify-content: center;
 }
 
 .agent-workspace-title h3 {
 color: #fff;
 font-size: 1.2rem;
 margin: 0;
 }
 
 .agent-workspace-title p {
 color: #9ca3af;
 font-size: 0.85rem;
 margin: 4px 0 0;
 }
 
 .agent-settings {
 padding: 20px 24px;
 background: rgba(255,255,255,0.02);
 }
 
 .agent-setting-group {
 margin-bottom: 20px;
 }
 
 .agent-setting-group:last-child {
 margin-bottom: 0;
 }
 
 .agent-setting-group label {
 display: block;
 color: #d1d5db;
 font-size: 0.85rem;
 margin-bottom: 10px;
 }
 
 .agent-setting-options {
 display: flex;
 flex-wrap: wrap;
 gap: 8px;
 }
 
 .agent-setting-option {
 padding: 8px 16px;
 background: rgba(255,255,255,0.05);
 border: 1px solid rgba(255,255,255,0.1);
 border-radius: 20px;
 color: #d1d5db;
 font-size: 0.85rem;
 cursor: pointer;
 transition: all 0.3s;
 }
 
 .agent-setting-option:hover {
 background: rgba(255,255,255,0.1);
 }
 
 .agent-setting-option-active {
 background: rgba(139,92,246,0.2);
 border-color: #8b5cf6;
 color: #8b5cf6;
 }
 
 .agent-setting-row {
 display: flex;
 gap: 30px;
 }
 
 .agent-setting-row-item {
 flex: 1;
 }
 
 .agent-setting-number {
 display: flex;
 align-items: center;
 gap: 12px;
 }
 
 .agent-setting-number button {
 width: 36px;
 height: 36px;
 background: rgba(255,255,255,0.1);
 border: 1px solid rgba(255,255,255,0.2);
 border-radius: 8px;
 color: #fff;
 font-size: 1.2rem;
 cursor: pointer;
 transition: all 0.3s;
 }
 
 .agent-setting-number button:hover {
 background: rgba(139,92,246,0.2);
 }
 
 .agent-setting-number span {
 min-width: 60px;
 text-align: center;
 color: #fff;
 font-size: 1rem;
 font-weight: 600;
 }
 
 .agent-input-section {
 padding: 20px 24px;
 }
 
 .agent-input-header {
 display: flex;
 justify-content: space-between;
 align-items: center;
 margin-bottom: 12px;
 }
 
 .agent-input-header h4 {
 color: #fff;
 font-size: 1rem;
 margin: 0;
 }
 
 .agent-input-count {
 color: #6b7280;
 font-size: 0.85rem;
 }
 
 .agent-textarea {
 width: 100%;
 min-height: 200px;
 padding: 16px;
 background: rgba(255,255,255,0.05);
 border: 1px solid rgba(255,255,255,0.15);
 border-radius: 12px;
 color: #fff;
 font-size: 1rem;
 font-family: inherit;
 resize: vertical;
 transition: all 0.3s;
 box-sizing: border-box;
 }
 
 .agent-textarea:focus {
 outline: none;
 border-color: #8b5cf6;
 box-shadow: 0 0 0 3px rgba(139,92,246,0.15);
 }
 
 .agent-textarea::placeholder {
 color: #6b7280;
 }
 
 .agent-action-bar {
 padding: 20px 24px;
 display: flex;
 justify-content: center;
 border-top: 1px solid rgba(255,255,255,0.1);
 }
 
 .agent-spinner {
 animation: spin 1s linear infinite;
 }
 
 @keyframes spin {
 to { transform: rotate(360deg); }
 }
 
 .agent-output-section {
 padding: 20px 24px;
 background: rgba(255,255,255,0.02);
 border-top: 1px solid rgba(255,255,255,0.1);
 }
 
 .agent-output-header {
 display: flex;
 justify-content: space-between;
 align-items: center;
 margin-bottom: 20px;
 }
 
 .agent-output-header h4 {
 color: #fff;
 font-size: 1rem;
 margin: 0;
 }
 
 .agent-output-actions {
 display: flex;
 gap: 10px;
 }
 
 .agent-output-card {
 background: rgba(255,255,255,0.05);
 border-radius: 12px;
 padding: 20px;
 margin-bottom: 16px;
 }
 
 .agent-output-card-title {
 color: #fff;
 font-size: 1.1rem;
 margin: 0 0 12px;
 }
 
 .agent-output-card-meta {
 display: flex;
 gap: 12px;
 flex-wrap: wrap;
 margin-top: 16px;
 }
 
 .agent-output-tag {
 padding: 4px 12px;
 background: rgba(139,92,246,0.15);
 border-radius: 12px;
 color: #a78bfa;
 font-size: 0.8rem;
 }
 
 .agent-output-content {
 color: #e5e7eb;
 line-height: 1.8;
 }
 
 .agent-output-content p {
 margin: 0 0 12px;
 }
 
 .agent-output-content p:last-child {
 margin-bottom: 0;
 }
 
 .agent-output-acts {
 margin-top: 16px;
 }
 
 .agent-output-acts h6 {
 color: #8b5cf6;
 font-size: 0.9rem;
 margin: 0 0 12px;
 }
 
 .agent-output-act {
 background: rgba(255,255,255,0.03);
 border-radius: 8px;
 padding: 12px;
 margin-bottom: 10px;
 }
 
 .agent-output-act:last-child {
 margin-bottom: 0;
 }
 
 .agent-output-act-header {
 display: flex;
 gap: 10px;
 margin-bottom: 8px;
 }
 
 .agent-output-act-number {
 color: #4a9eff;
 font-weight: 600;
 font-size: 0.85rem;
 }
 
 .agent-output-act-name {
 color: #d1d5db;
 font-size: 0.85rem;
 }
 
 .agent-output-act-beats {
 display: flex;
 flex-wrap: wrap;
 gap: 8px;
 }
 
 .agent-output-beat {
 padding: 4px 10px;
 background: rgba(74,158,255,0.15);
 border-radius: 8px;
 color: #60a5fa;
 font-size: 0.8rem;
 }
 
 .agent-output-characters {
 margin-top: 16px;
 }
 
 .agent-output-characters h6 {
 color: #8b5cf6;
 font-size: 0.9rem;
 margin: 0 0 12px;
 }
 
 .agent-output-character {
 display: flex;
 justify-content: space-between;
 padding: 8px 12px;
 background: rgba(255,255,255,0.03);
 border-radius: 8px;
 margin-bottom: 6px;
 }
 
 .agent-output-character-name {
 color: #fff;
 font-weight: 600;
 }
 
 .agent-output-character-arc {
 color: #9ca3af;
 font-size: 0.85rem;
 }
 
 .agent-output-analysis {
 margin-top: 16px;
 }
 
 .agent-output-analysis h6 {
 color: #8b5cf6;
 font-size: 0.9rem;
 margin: 0 0 12px;
 }
 
 .agent-output-analysis-score {
 color: #4ade80;
 font-size: 1rem;
 font-weight: 600;
 margin-bottom: 12px;
 }
 
 .agent-output-analysis-section {
 margin-bottom: 12px;
 }
 
 .agent-output-analysis-section:last-child {
 margin-bottom: 0;
 }
 
 .agent-output-analysis-label {
 color: #d1d5db;
 font-size: 0.85rem;
 display: block;
 margin-bottom: 6px;
 }
 
 .agent-output-analysis-section ul {
 margin: 0;
 padding-left: 20px;
 }
 
 .agent-output-analysis-section li {
 color: #9ca3af;
 font-size: 0.85rem;
 margin-bottom: 4px;
 }
 
 .agent-output-status {
 display: flex;
 align-items: center;
 gap: 10px;
 margin-bottom: 16px;
 font-size: 1.2rem;
 font-weight: 600;
 }
 
 .agent-output-status.pass {
 color: #4ade80;
 }
 
 .agent-output-status.fail, .agent-output-status.warning {
 color: #fbbf24;
 }
 
 .agent-output-critical, .agent-output-warnings, .agent-output-facts, .agent-output-fixes {
 margin-bottom: 16px;
 }
 
 .agent-output-critical h6, .agent-output-warnings h6, .agent-output-facts h6, .agent-output-fixes h6 {
 color: #d1d5db;
 font-size: 0.9rem;
 margin: 0 0 8px;
 }
 
 .agent-output-critical ul {
 color: #f87171;
 }
 
 .agent-output-warnings ul {
 color: #fbbf24;
 }
 
 .agent-output-facts ul {
 color: #4ade80;
 }
 
 .agent-output-fixes ul {
 color: #60a5fa;
 }
 
 .agent-output-critical li, .agent-output-warnings li, .agent-output-facts li, .agent-output-fixes li {
 font-size: 0.85rem;
 margin-bottom: 4px;
 }
 
 .agent-output-style-metrics {
 display: grid;
 grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
 gap: 16px;
 margin-bottom: 16px;
 }
 
 .agent-output-style-metric {
 background: rgba(255,255,255,0.03);
 border-radius: 8px;
 padding: 12px;
 text-align: center;
 }
 
 .agent-output-style-label {
 display: block;
 color: #9ca3af;
 font-size: 0.8rem;
 margin-bottom: 4px;
 }
 
 .agent-output-style-value {
 color: #fff;
 font-size: 1rem;
 font-weight: 600;
 }
 
 .agent-output-polished {
 margin-top: 16px;
 }
 
 .agent-output-polished h6 {
 color: #8b5cf6;
 font-size: 0.9rem;
 margin: 0 0 12px;
 }
 
 .agent-output-drift {
 margin-top: 16px;
 }
 
 .agent-output-drift h6 {
 color: #fbbf24;
 font-size: 0.9rem;
 margin: 0 0 8px;
 }
 
 .agent-output-drift li {
 color: #fbbf24;
 font-size: 0.85rem;
 }
 
 .agent-history {
 padding: 20px 24px;
 border-top: 1px solid rgba(255,255,255,0.1);
 }
 
 .agent-history h4 {
 color: #d1d5db;
 font-size: 0.9rem;
 margin: 0 0 12px;
 }
 
 .agent-history-list {
 display: flex;
 flex-wrap: wrap;
 gap: 10px;
 }
 
 .agent-history-item {
 display: flex;
 align-items: center;
 gap: 8px;
 padding: 8px 16px;
 background: rgba(255,255,255,0.05);
 border-radius: 20px;
 cursor: pointer;
 transition: all 0.3s;
 }
 
 .agent-history-item:hover {
 background: rgba(255,255,255,0.1);
 }
 
 .agent-history-icon {
 width: 28px;
 height: 28px;
 border-radius: 6px;
 display: flex;
 align-items: center;
 justify-content: center;
 }
 
 .agent-history-agent {
 color: #fff;
 font-size: 0.85rem;
 }
 
 .agent-history-time {
 color: #6b7280;
 font-size: 0.75rem;
 }
 `}</style>
 </div>);
}

