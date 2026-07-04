import css from './CodexPanel.module.css'
import clsx from 'clsx'
import React, { useState, useEffect, useCallback } from 'react';
import {
  Users, MapPin, GitBranch, Calendar, Plus, Edit2, Trash2,
  X, Search, Heart, Shield, Swords, BookOpen, Sparkles, Link2,
  Clock, AlertTriangle, CheckCircle, Eye, FileText, Tag,
  ChevronRight, Loader2, Filter
} from 'lucide-react';
import CharacterGraph from '../components/CharacterGraph';

/* =========================================================
   CodexPanel v4.0 — 世界观（深夜书房主题）
   ========================================================= */

const CHARACTER_TYPES = [
  { id: 'protagonist', label: '主角', icon: Sparkles, color: 'var(--amber)' },
  { id: 'antagonist', label: '反派', icon: Swords, color: 'var(--error)' },
  { id: 'supporting', label: '配角', icon: Shield, color: '#6b9b7a' },
  { id: 'love_interest', label: '恋爱对象', icon: Heart, color: '#a08080' },
  { id: 'mentor', label: '导师', icon: BookOpen, color: '#7a8a9a' },
];

const LOCATION_TYPES = [
  { id: 'city', label: '城市' },
  { id: 'building', label: '建筑' },
  { id: 'landmark', label: '地标' },
  { id: 'wilderness', label: '野外' },
  { id: 'other', label: '其他' },
];

const FORESHADOWING_STATUS = [
  { id: 'planted', label: '已埋下', color: 'var(--warning)' },
  { id: 'developing', label: '推进中', color: 'var(--amber)' },
  { id: 'resolved', label: '已回收', color: '#6b9b7a' },
  { id: 'abandoned', label: '已废弃', color: 'var(--text-faint)' },
];

export default function CodexPanel({
  characters: initialCharacters = [],
  locations: initialLocations = [],
  onAddCharacter,
  onAddLocation,
  selectedProjectId,
}) {
  const [activeTab, setActiveTab] = useState('characters');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Local extended state
  const [characters, setCharacters] = useState(initialCharacters);
  const [locations, setLocations] = useState(initialLocations);
  const [relationships, setRelationships] = useState([]);
  const [events, setEvents] = useState([]);
  const [loreEntries, setLoreEntries] = useState([]);
  const [foreshadowings, setForeshadowings] = useState([]);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // create | edit
  const [editingItem, setEditingItem] = useState(null);

  // Form states
  const [charForm, setCharForm] = useState({
    name: '', type: 'protagonist', description: '', age: '', gender: '',
    appearance: '', personality: '', background: '', abilities: '', notes: ''
  });
  const [locForm, setLocForm] = useState({
    name: '', type: 'city', description: '', significance: '', notes: ''
  });
  const [eventForm, setEventForm] = useState({
    name: '', chapter: '', description: '', importance: 'normal', notes: ''
  });
  const [loreForm, setLoreForm] = useState({
    title: '', category: 'power_system', content: '', notes: ''
  });
  const [foreForm, setForeForm] = useState({
    description: '', chapterPlanted: '', targetChapter: '', status: 'planted', notes: ''
  });

  // Sync props to local state
  useEffect(() => {
    setCharacters(initialCharacters);
  }, [initialCharacters]);

  useEffect(() => {
    setLocations(initialLocations);
  }, [initialLocations]);

  // Load local data from localStorage when project changes
  useEffect(() => {
    if (!selectedProjectId) return;
    const prefix = `codex_${selectedProjectId}_`;
    try {
      const savedRel = localStorage.getItem(prefix + 'relationships');
      const savedEvt = localStorage.getItem(prefix + 'events');
      const savedLore = localStorage.getItem(prefix + 'lore');
      const savedFore = localStorage.getItem(prefix + 'foreshadowing');
      if (savedRel) setRelationships(JSON.parse(savedRel));
      if (savedEvt) setEvents(JSON.parse(savedEvt));
      if (savedLore) setLoreEntries(JSON.parse(savedLore));
      if (savedFore) setForeshadowings(JSON.parse(savedFore));
    } catch (e) {
      console.error('加载本地数据失败:', e);
    }
  }, [selectedProjectId]);

  // Save local data
  useEffect(() => {
    if (!selectedProjectId) return;
    const prefix = `codex_${selectedProjectId}_`;
    localStorage.setItem(prefix + 'relationships', JSON.stringify(relationships));
    localStorage.setItem(prefix + 'events', JSON.stringify(events));
    localStorage.setItem(prefix + 'lore', JSON.stringify(loreEntries));
    localStorage.setItem(prefix + 'foreshadowing', JSON.stringify(foreshadowings));
  }, [selectedProjectId, relationships, events, loreEntries, foreshadowings]);

  // Simulate loading on tab switch
  const handleTabSwitch = useCallback((tabId) => {
    if (tabId === activeTab) return;
    setLoading(true);
    setTimeout(() => {
      setActiveTab(tabId);
      setLoading(false);
    }, 400);
  }, [activeTab]);

  const tabs = [
    { id: 'characters', label: '角色', icon: Users, count: characters.length },
    { id: 'locations', label: '地点', icon: MapPin, count: locations.length },
    { id: 'relations', label: '关系', icon: GitBranch, count: relationships.length },
    { id: 'events', label: '时间线', icon: Calendar, count: events.length },
    { id: 'lore', label: '设定', icon: BookOpen, count: loreEntries.length },
    { id: 'foreshadowing', label: '伏笔', icon: Eye, count: foreshadowings.length },
  ];

  // ====== Character logic ======
  const openCharModal = (char = null) => {
    if (char) {
      setModalMode('edit');
      setEditingItem(char);
      setCharForm({
        name: char.name || '', type: char.type || 'protagonist',
        description: char.description || '', age: char.age || '',
        gender: char.gender || '', appearance: char.appearance || '',
        personality: char.personality || '', background: char.background || '',
        abilities: char.abilities || '', notes: char.notes || ''
      });
    } else {
      setModalMode('create');
      setEditingItem(null);
      setCharForm({
        name: '', type: 'protagonist', description: '', age: '', gender: '',
        appearance: '', personality: '', background: '', abilities: '', notes: ''
      });
    }
    setShowModal(true);
  };

  const saveCharacter = () => {
    if (!charForm.name.trim()) return;
    const newChar = { ...charForm, id: editingItem?.id || `char_${Date.now()}` };
    let updated;
    if (editingItem) {
      updated = characters.map(c => c.id === editingItem.id ? newChar : c);
    } else {
      updated = [...characters, newChar];
    }
    setCharacters(updated);
    if (onAddCharacter && !editingItem) {
      onAddCharacter(charForm.name, charForm.description);
    }
    setShowModal(false);
  };

  const deleteCharacter = (id) => {
    setCharacters(prev => prev.filter(c => c.id !== id));
    setRelationships(prev => prev.filter(r => r.source !== id && r.target !== id));
  };

  // ====== Location logic ======
  const openLocModal = (loc = null) => {
    if (loc) {
      setModalMode('edit');
      setEditingItem(loc);
      setLocForm({
        name: loc.name || '', type: loc.type || 'city',
        description: loc.description || '', significance: loc.significance || '', notes: loc.notes || ''
      });
    } else {
      setModalMode('create');
      setEditingItem(null);
      setLocForm({ name: '', type: 'city', description: '', significance: '', notes: '' });
    }
    setShowModal(true);
  };

  const saveLocation = () => {
    if (!locForm.name.trim()) return;
    const newLoc = { ...locForm, id: editingItem?.id || `loc_${Date.now()}` };
    let updated;
    if (editingItem) {
      updated = locations.map(l => l.id === editingItem.id ? newLoc : l);
    } else {
      updated = [...locations, newLoc];
    }
    setLocations(updated);
    if (onAddLocation && !editingItem) {
      onAddLocation(locForm.name, locForm.description);
    }
    setShowModal(false);
  };

  const deleteLocation = (id) => {
    setLocations(prev => prev.filter(l => l.id !== id));
  };

  // ====== Event logic ======
  const openEventModal = (evt = null) => {
    if (evt) {
      setModalMode('edit');
      setEditingItem(evt);
      setEventForm({
        name: evt.name || '', chapter: evt.chapter || '',
        description: evt.description || '', importance: evt.importance || 'normal', notes: evt.notes || ''
      });
    } else {
      setModalMode('create');
      setEditingItem(null);
      setEventForm({ name: '', chapter: '', description: '', importance: 'normal', notes: '' });
    }
    setShowModal(true);
  };

  const saveEvent = () => {
    if (!eventForm.name.trim()) return;
    const newEvt = { ...eventForm, id: editingItem?.id || `evt_${Date.now()}` };
    if (editingItem) {
      setEvents(prev => prev.map(e => e.id === editingItem.id ? newEvt : e));
    } else {
      setEvents(prev => [...prev, newEvt]);
    }
    setShowModal(false);
  };

  const deleteEvent = (id) => {
    setEvents(prev => prev.filter(e => e.id !== id));
  };

  // ====== Lore logic ======
  const openLoreModal = (lore = null) => {
    if (lore) {
      setModalMode('edit');
      setEditingItem(lore);
      setLoreForm({
        title: lore.title || '', category: lore.category || 'power_system',
        content: lore.content || '', notes: lore.notes || ''
      });
    } else {
      setModalMode('create');
      setEditingItem(null);
      setLoreForm({ title: '', category: 'power_system', content: '', notes: '' });
    }
    setShowModal(true);
  };

  const saveLore = () => {
    if (!loreForm.title.trim()) return;
    const newLore = { ...loreForm, id: editingItem?.id || `lore_${Date.now()}` };
    if (editingItem) {
      setLoreEntries(prev => prev.map(l => l.id === editingItem.id ? newLore : l));
    } else {
      setLoreEntries(prev => [...prev, newLore]);
    }
    setShowModal(false);
  };

  const deleteLore = (id) => {
    setLoreEntries(prev => prev.filter(l => l.id !== id));
  };

  // ====== Foreshadowing logic ======
  const openForeModal = (fore = null) => {
    if (fore) {
      setModalMode('edit');
      setEditingItem(fore);
      setForeForm({
        description: fore.description || '', chapterPlanted: fore.chapterPlanted || '',
        targetChapter: fore.targetChapter || '', status: fore.status || 'planted', notes: fore.notes || ''
      });
    } else {
      setModalMode('create');
      setEditingItem(null);
      setForeForm({ description: '', chapterPlanted: '', targetChapter: '', status: 'planted', notes: '' });
    }
    setShowModal(true);
  };

  const saveFore = () => {
    if (!foreForm.description.trim()) return;
    const newFore = { ...foreForm, id: editingItem?.id || `fore_${Date.now()}` };
    if (editingItem) {
      setForeshadowings(prev => prev.map(f => f.id === editingItem.id ? newFore : f));
    } else {
      setForeshadowings(prev => [...prev, newFore]);
    }
    setShowModal(false);
  };

  const deleteFore = (id) => {
    setForeshadowings(prev => prev.filter(f => f.id !== id));
  };

  // ====== Helpers ======
  const typeIcon = (type) => {
    const config = CHARACTER_TYPES.find(t => t.id === type);
    if (config) {
      const Icon = config.icon;
      return <Icon size={14} style={{ color: config.color }} />;
    }
    return <Users size={14} />;
  };

  const typeLabel = (type) => CHARACTER_TYPES.find(t => t.id === type)?.label || '未知';
  const typeColor = (type) => CHARACTER_TYPES.find(t => t.id === type)?.color || 'var(--text-faint)';

  const locTypeLabel = (type) => LOCATION_TYPES.find(t => t.id === type)?.label || '其他';

  const foreStatusLabel = (status) => FORESHADOWING_STATUS.find(s => s.id === status)?.label || '未知';
  const foreStatusColor = (status) => FORESHADOWING_STATUS.find(s => s.id === status)?.color || 'var(--text-faint)';

  // Filtered data
  const filteredChars = characters.filter(c =>
    !searchQuery || c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (c.personality && c.personality.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredLocs = locations.filter(l =>
    !searchQuery || l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (l.description && l.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredEvents = events.filter(e =>
    !searchQuery || e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (e.description && e.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredLore = loreEntries.filter(l =>
    !searchQuery || l.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (l.content && l.content.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredFore = foreshadowings.filter(f =>
    !searchQuery || f.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // ====== Render ======
  const renderInkLoader = () => (
    <div className={css.inkLoader}>
      <div className={css.inkDrop} />
      <span className={css.inkText}>墨水晕染中...</span>
    </div>
  );

  return (
    <div className={css.codexContainer}>
      {/* Header */}
      <div className={css.header}>
        <div>
          <h1 className={css.title}>世界观</h1>
          <p className={css.subtitle}>管理角色、地点、设定与伏笔</p>
        </div>
        <div className={css.searchBox}>
          <Search size={14} style={{ color: 'var(--text-faint)', flexShrink: 0 }} />
          <input
            className={css.searchInput}
            placeholder="搜索世界观内容..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button className={css.searchClear} onClick={() => setSearchQuery('')}>
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className={css.tabBar} role="tablist" aria-label="世界观分类">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              className={clsx(css.tab, isActive && css.tabActive)}
              onClick={() => handleTabSwitch(tab.id)}
              role="tab"
              aria-selected={isActive}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
              <span className={css.tabCount}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className={css.contentArea}>
        {loading ? renderInkLoader() : (
          <div className={css.fadeIn}>
            {/* ========== CHARACTERS ========== */}
            {activeTab === 'characters' && (
              <div>
                <div className={css.sectionHeader}>
                  <span className={css.sectionTitle}>
                    <Users size={16} /> 角色列表
                  </span>
                  <button className={css.addButton} onClick={() => openCharModal()}>
                    <Plus size={14} />
                    <span>添加角色</span>
                  </button>
                </div>

                {filteredChars.length === 0 ? (
                  <div className={css.emptyState}>
                    <Users size={48} style={{ opacity: 0.3, marginBottom: 16 }} />
                    <p style={{ color: 'var(--text-faint)', fontSize: 14 }}>暂无角色</p>
                    <p style={{ color: 'var(--text-faint)', fontSize: 12, opacity: 0.7 }}>点击上方按钮添加你的第一个角色</p>
                  </div>
                ) : (
                  <div className={css.charGrid}>
                    {filteredChars.map(char => {
                      const color = typeColor(char.type);
                      return (
                        <div key={char.id} className={css.charCard} style={{ borderTop: `3px solid ${color}` }}>
                          <div className={css.charCardHeader}>
                            <div className={css.charAvatar} style={{ background: `${color}18`, color: color, border: `1px solid ${color}30` }}>
                              {char.name.charAt(0)}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div className={css.charName}>{char.name}</div>
                              <div className={css.charType}>
                                {typeIcon(char.type)}
                                <span>{typeLabel(char.type)}</span>
                              </div>
                            </div>
                            {char.source && (
                              <span className={css.sourceTag}>{'来自：' + char.source}</span>
                            )}
                            <div className={css.cardActions}>
                              <button className={css.actionBtn} onClick={() => openCharModal(char)} title="编辑">
                                <Edit2 size={13} />
                              </button>
                              <button className={css.actionBtn} onClick={() => deleteCharacter(char.id)} title="删除">
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>

                          <div className={css.charCardBody}>
                            {char.description && (
                              <p className={css.charDesc}>{char.description}</p>
                            )}
                            <div className={css.charMeta}>
                              {char.age && <span className={css.metaTag}>年龄: {char.age}</span>}
                              {char.gender && <span className={css.metaTag}>性别: {char.gender}</span>}
                            </div>
                            {char.personality && (
                              <div className={css.tagRow}>
                                {char.personality.split(/[,，、]/).filter(Boolean).map((t, i) => (
                                  <span key={i} className={css.tag}>{t.trim()}</span>
                                ))}
                              </div>
                            )}
                            {char.abilities && (
                              <div className={css.abilityBox}>
                                <Sparkles size={12} style={{ color: 'var(--amber)', flexShrink: 0 }} />
                                <span className={css.abilityText}>{char.abilities}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    <button className={css.addCard} onClick={() => openCharModal()}>
                      <Plus size={24} style={{ color: 'var(--text-faint)', marginBottom: 8 }} />
                      <span style={{ color: 'var(--text-faint)', fontSize: 14 }}>添加角色</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ========== LOCATIONS ========== */}
            {activeTab === 'locations' && (
              <div>
                <div className={css.sectionHeader}>
                  <span className={css.sectionTitle}>
                    <MapPin size={16} /> 地点列表
                  </span>
                  <button className={css.addButton} onClick={() => openLocModal()}>
                    <Plus size={14} />
                    <span>添加地点</span>
                  </button>
                </div>

                {filteredLocs.length === 0 ? (
                  <div className={css.emptyState}>
                    <MapPin size={48} style={{ opacity: 0.3, marginBottom: 16 }} />
                    <p style={{ color: 'var(--text-faint)', fontSize: 14 }}>暂无地点</p>
                    <p style={{ color: 'var(--text-faint)', fontSize: 12, opacity: 0.7 }}>构建你的世界，从第一个地点开始</p>
                  </div>
                ) : (
                  <div className={css.locGrid}>
                    {filteredLocs.map(loc => (
                      <div key={loc.id} className={css.locCard}>
                        <div className={css.locCardHeader}>
                          <div className={css.locIcon}>
                            <MapPin size={18} style={{ color: 'var(--amber)' }} />
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className={css.locName}>{loc.name}</div>
                            <span className={css.locTypeTag}>{locTypeLabel(loc.type)}</span>
                          </div>
                          {loc.source && (
                            <span className={css.sourceTag}>{'来自：' + loc.source}</span>
                          )}
                          <div className={css.cardActions}>
                            <button className={css.actionBtn} onClick={() => openLocModal(loc)}>
                              <Edit2 size={13} />
                            </button>
                            <button className={css.actionBtn} onClick={() => deleteLocation(loc.id)}>
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                        {loc.description && <p className={css.locDesc}>{loc.description}</p>}
                        {loc.significance && (
                          <div className={css.significanceBox}>
                            <AlertTriangle size={12} style={{ color: 'var(--warning)', flexShrink: 0 }} />
                            <span style={{ color: 'var(--warning)', fontSize: 12 }}>{loc.significance}</span>
                          </div>
                        )}
                      </div>
                    ))}

                    <button className={css.addCard} onClick={() => openLocModal()}>
                      <Plus size={24} style={{ color: 'var(--text-faint)', marginBottom: 8 }} />
                      <span style={{ color: 'var(--text-faint)', fontSize: 14 }}>添加地点</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ========== RELATIONS ========== */}
            {activeTab === 'relations' && (
              <div>
                <div className={css.sectionHeader}>
                  <span className={css.sectionTitle}>
                    <GitBranch size={16} /> 关系图谱
                  </span>
                </div>
                {characters.length > 0 ? (
                  <div className={css.relationGraph}>
                    <CharacterGraph characters={characters} relationships={relationships} />
                  </div>
                ) : (
                  <div className={css.emptyState}>
                    <GitBranch size={48} style={{ opacity: 0.3, marginBottom: 16 }} />
                    <p style={{ color: 'var(--text-faint)', fontSize: 14 }}>暂无关系数据</p>
                    <p style={{ color: 'var(--text-faint)', fontSize: 12, opacity: 0.7 }}>先添加角色，然后在这里查看关系图谱</p>
                  </div>
                )}
              </div>
            )}

            {/* ========== EVENTS / TIMELINE ========== */}
            {activeTab === 'events' && (
              <div>
                <div className={css.sectionHeader}>
                  <span className={css.sectionTitle}>
                    <Calendar size={16} /> 故事时间线
                  </span>
                  <button className={css.addButton} onClick={() => openEventModal()}>
                    <Plus size={14} />
                    <span>添加事件</span>
                  </button>
                </div>

                {filteredEvents.length === 0 ? (
                  <div className={css.emptyState}>
                    <Calendar size={48} style={{ opacity: 0.3, marginBottom: 16 }} />
                    <p style={{ color: 'var(--text-faint)', fontSize: 14 }}>暂无事件</p>
                    <p style={{ color: 'var(--text-faint)', fontSize: 12, opacity: 0.7 }}>记录故事中的关键事件，构建时间线</p>
                  </div>
                ) : (
                  <div className={css.timelineContainer}>
                    <div className={css.timelineLine} />
                    {filteredEvents.sort((a, b) => (parseInt(a.chapter) || 0) - (parseInt(b.chapter) || 0)).map((evt, idx) => (
                      <div key={evt.id} className={css.timelineItem}>
                        <div className={css.timelineDot} />
                        <div className={css.timelineCard}>
                          <div className={css.timelineHeader}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span className={css.timelineChapter}>{evt.chapter ? `第${evt.chapter}章` : '未指定'}</span>
                              <h4 className={css.timelineTitle}>{evt.name}</h4>
                            </div>
                            <div className={css.cardActions}>
                              <button className={css.actionBtn} onClick={() => openEventModal(evt)}>
                                <Edit2 size={13} />
                              </button>
                              <button className={css.actionBtn} onClick={() => deleteEvent(evt.id)}>
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                          {evt.description && <p className={css.timelineDesc}>{evt.description}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ========== LORE / SETTINGS ========== */}
            {activeTab === 'lore' && (
              <div>
                <div className={css.sectionHeader}>
                  <span className={css.sectionTitle}>
                    <BookOpen size={16} /> 世界设定
                  </span>
                  <button className={css.addButton} onClick={() => openLoreModal()}>
                    <Plus size={14} />
                    <span>添加设定</span>
                  </button>
                </div>

                {filteredLore.length === 0 ? (
                  <div className={css.emptyState}>
                    <BookOpen size={48} style={{ opacity: 0.3, marginBottom: 16 }} />
                    <p style={{ color: 'var(--text-faint)', fontSize: 14 }}>暂无设定</p>
                    <p style={{ color: 'var(--text-faint)', fontSize: 12, opacity: 0.7 }}>记录力量体系、世界观规则、历史年表等</p>
                  </div>
                ) : (
                  <div className={css.loreGrid}>
                    {filteredLore.map(lore => {
                      const categoryColors = {
                        power_system: '#d4a574',
                        rule: '#6b9b7a',
                        history: '#b89b5a',
                        culture: '#7a8a9a',
                        other: 'var(--text-faint)',
                      };
                      const categoryLabels = {
                        power_system: '力量体系',
                        rule: '规则',
                        history: '历史',
                        culture: '文化',
                        other: '其他',
                      };
                      return (
                        <div key={lore.id} className={css.loreCard}>
                          <div className={css.loreCardHeader}>
                            <span className={css.loreCategory} style={{ color: categoryColors[lore.category] || 'var(--text-faint)', borderColor: `${categoryColors[lore.category] || 'var(--text-faint)'}30`, background: `${categoryColors[lore.category] || 'var(--text-faint)'}10` }}>
                              {categoryLabels[lore.category] || '其他'}
                            </span>
                            <div className={css.cardActions}>
                              <button className={css.actionBtn} onClick={() => openLoreModal(lore)}>
                                <Edit2 size={13} />
                              </button>
                              <button className={css.actionBtn} onClick={() => deleteLore(lore.id)}>
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                          <h4 className={css.loreTitle}>{lore.title}</h4>
                          <p className={css.loreContent}>{lore.content}</p>
                        </div>
                      );
                    })}

                    <button className={css.addCard} onClick={() => openLoreModal()}>
                      <Plus size={24} style={{ color: 'var(--text-faint)', marginBottom: 8 }} />
                      <span style={{ color: 'var(--text-faint)', fontSize: 14 }}>添加设定</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ========== FORESHADOWING ========== */}
            {activeTab === 'foreshadowing' && (
              <div>
                <div className={css.sectionHeader}>
                  <span className={css.sectionTitle}>
                    <Eye size={16} /> 伏笔追踪
                  </span>
                  <button className={css.addButton} onClick={() => openForeModal()}>
                    <Plus size={14} />
                    <span>添加伏笔</span>
                  </button>
                </div>

                {filteredFore.length === 0 ? (
                  <div className={css.emptyState}>
                    <Eye size={48} style={{ opacity: 0.3, marginBottom: 16 }} />
                    <p style={{ color: 'var(--text-faint)', fontSize: 14 }}>暂无伏笔</p>
                    <p style={{ color: 'var(--text-faint)', fontSize: 12, opacity: 0.7 }}>追踪已埋下的伏笔，确保它们得到回收</p>
                  </div>
                ) : (
                  <div className={css.foreList}>
                    {filteredFore.map(fore => {
                      const statusColor = foreStatusColor(fore.status);
                      return (
                        <div key={fore.id} className={css.foreCard}>
                          <div className={css.foreCardHeader}>
                            <span className={css.foreStatus} style={{ color: statusColor, borderColor: `${statusColor}40`, background: `${statusColor}15` }}>
                              <Clock size={12} />
                              {foreStatusLabel(fore.status)}
                            </span>
                            <div className={css.cardActions}>
                              <button className={css.actionBtn} onClick={() => openForeModal(fore)}>
                                <Edit2 size={13} />
                              </button>
                              <button className={css.actionBtn} onClick={() => deleteFore(fore.id)}>
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                          <p className={css.foreDesc}>{fore.description}</p>
                          <div className={css.foreMeta}>
                            {fore.chapterPlanted && (
                              <span className={css.foreMetaTag}>
                                <Tag size={12} /> 埋下: 第{fore.chapterPlanted}章
                              </span>
                            )}
                            {fore.targetChapter && (
                              <span className={css.foreMetaTag}>
                                <TargetIcon size={12} /> 目标: 第{fore.targetChapter}章
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    <button className={css.addCard} onClick={() => openForeModal()}>
                      <Plus size={24} style={{ color: 'var(--text-faint)', marginBottom: 8 }} />
                      <span style={{ color: 'var(--text-faint)', fontSize: 14 }}>添加伏笔</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className={css.modalOverlay} onClick={() => setShowModal(false)}>
          <div className={css.modal} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className={css.modalHeader}>
              <h3 className={css.modalTitle}>
                {modalMode === 'edit' ? '编辑' : '添加'}
                {activeTab === 'characters' && '角色'}
                {activeTab === 'locations' && '地点'}
                {activeTab === 'events' && '事件'}
                {activeTab === 'lore' && '设定'}
                {activeTab === 'foreshadowing' && '伏笔'}
              </h3>
              <button className={css.modalClose} onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className={css.modalBody}>
              {/* Character Form */}
              {activeTab === 'characters' && (
                <div className={css.formGrid}>
                  <div className={css.formRow}>
                    <div className={css.formGroup}>
                      <label className={css.formLabel}>角色名称 *</label>
                      <input
                        className={css.formInput}
                        value={charForm.name}
                        onChange={e => setCharForm(f => ({ ...f, name: e.target.value }))}
                        placeholder="输入角色名称"
                        autoFocus
                      />
                    </div>
                    <div className={css.formGroup}>
                      <label className={css.formLabel}>类型</label>
                      <select
                        className={css.formSelect}
                        value={charForm.type}
                        onChange={e => setCharForm(f => ({ ...f, type: e.target.value }))}
                      >
                        {CHARACTER_TYPES.map(t => (
                          <option key={t.id} value={t.id}>{t.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className={css.formRow}>
                    <div className={css.formGroup}>
                      <label className={css.formLabel}>年龄</label>
                      <input
                        className={css.formInput}
                        value={charForm.age}
                        onChange={e => setCharForm(f => ({ ...f, age: e.target.value }))}
                        placeholder="例如: 24岁"
                      />
                    </div>
                    <div className={css.formGroup}>
                      <label className={css.formLabel}>性别</label>
                      <input
                        className={css.formInput}
                        value={charForm.gender}
                        onChange={e => setCharForm(f => ({ ...f, gender: e.target.value }))}
                        placeholder="例如: 男"
                      />
                    </div>
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>角色简介</label>
                    <textarea
                      className={css.formTextarea}
                      value={charForm.description}
                      onChange={e => setCharForm(f => ({ ...f, description: e.target.value }))}
                      placeholder="简要描述这个角色..."
                      rows={3}
                    />
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>外貌特征</label>
                    <textarea
                      className={css.formTextarea}
                      value={charForm.appearance}
                      onChange={e => setCharForm(f => ({ ...f, appearance: e.target.value }))}
                      placeholder="描述外貌..."
                      rows={2}
                    />
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>性格特点（用逗号分隔）</label>
                    <input
                      className={css.formInput}
                      value={charForm.personality}
                      onChange={e => setCharForm(f => ({ ...f, personality: e.target.value }))}
                      placeholder="例如: 冷静, 果断, 多疑"
                    />
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>背景故事</label>
                    <textarea
                      className={css.formTextarea}
                      value={charForm.background}
                      onChange={e => setCharForm(f => ({ ...f, background: e.target.value }))}
                      placeholder="角色的过去和经历..."
                      rows={3}
                    />
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>能力/技能</label>
                    <textarea
                      className={css.formTextarea}
                      value={charForm.abilities}
                      onChange={e => setCharForm(f => ({ ...f, abilities: e.target.value }))}
                      placeholder="角色拥有的能力或技能..."
                      rows={2}
                    />
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>备注</label>
                    <textarea
                      className={css.formTextarea}
                      value={charForm.notes}
                      onChange={e => setCharForm(f => ({ ...f, notes: e.target.value }))}
                      placeholder="其他备注..."
                      rows={2}
                    />
                  </div>
                </div>
              )}

              {/* Location Form */}
              {activeTab === 'locations' && (
                <div className={css.formGrid}>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>地点名称 *</label>
                    <input
                      className={css.formInput}
                      value={locForm.name}
                      onChange={e => setLocForm(f => ({ ...f, name: e.target.value }))}
                      placeholder="输入地点名称"
                      autoFocus
                    />
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>类型</label>
                    <select
                      className={css.formSelect}
                      value={locForm.type}
                      onChange={e => setLocForm(f => ({ ...f, type: e.target.value }))}
                    >
                      {LOCATION_TYPES.map(t => (
                        <option key={t.id} value={t.id}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>描述</label>
                    <textarea
                      className={css.formTextarea}
                      value={locForm.description}
                      onChange={e => setLocForm(f => ({ ...f, description: e.target.value }))}
                      placeholder="描述这个地点..."
                      rows={3}
                    />
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>重要性/意义</label>
                    <textarea
                      className={css.formTextarea}
                      value={locForm.significance}
                      onChange={e => setLocForm(f => ({ ...f, significance: e.target.value }))}
                      placeholder="这个地点在故事中的重要性..."
                      rows={2}
                    />
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>备注</label>
                    <textarea
                      className={css.formTextarea}
                      value={locForm.notes}
                      onChange={e => setLocForm(f => ({ ...f, notes: e.target.value }))}
                      placeholder="其他备注..."
                      rows={2}
                    />
                  </div>
                </div>
              )}

              {/* Event Form */}
              {activeTab === 'events' && (
                <div className={css.formGrid}>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>事件名称 *</label>
                    <input
                      className={css.formInput}
                      value={eventForm.name}
                      onChange={e => setEventForm(f => ({ ...f, name: e.target.value }))}
                      placeholder="输入事件名称"
                      autoFocus
                    />
                  </div>
                  <div className={css.formRow}>
                    <div className={css.formGroup}>
                      <label className={css.formLabel}>所在章节</label>
                      <input
                        className={css.formInput}
                        value={eventForm.chapter}
                        onChange={e => setEventForm(f => ({ ...f, chapter: e.target.value }))}
                        placeholder="例如: 12"
                      />
                    </div>
                    <div className={css.formGroup}>
                      <label className={css.formLabel}>重要性</label>
                      <select
                        className={css.formSelect}
                        value={eventForm.importance}
                        onChange={e => setEventForm(f => ({ ...f, importance: e.target.value }))}
                      >
                        <option value="normal">普通</option>
                        <option value="medium">重要</option>
                        <option value="high">关键</option>
                      </select>
                    </div>
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>描述</label>
                    <textarea
                      className={css.formTextarea}
                      value={eventForm.description}
                      onChange={e => setEventForm(f => ({ ...f, description: e.target.value }))}
                      placeholder="描述这个事件..."
                      rows={4}
                    />
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>备注</label>
                    <textarea
                      className={css.formTextarea}
                      value={eventForm.notes}
                      onChange={e => setEventForm(f => ({ ...f, notes: e.target.value }))}
                      placeholder="其他备注..."
                      rows={2}
                    />
                  </div>
                </div>
              )}

              {/* Lore Form */}
              {activeTab === 'lore' && (
                <div className={css.formGrid}>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>设定标题 *</label>
                    <input
                      className={css.formInput}
                      value={loreForm.title}
                      onChange={e => setLoreForm(f => ({ ...f, title: e.target.value }))}
                      placeholder="输入设定标题"
                      autoFocus
                    />
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>分类</label>
                    <select
                      className={css.formSelect}
                      value={loreForm.category}
                      onChange={e => setLoreForm(f => ({ ...f, category: e.target.value }))}
                    >
                      <option value="power_system">力量体系</option>
                      <option value="rule">规则</option>
                      <option value="history">历史</option>
                      <option value="culture">文化</option>
                      <option value="other">其他</option>
                    </select>
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>内容</label>
                    <textarea
                      className={css.formTextarea}
                      value={loreForm.content}
                      onChange={e => setLoreForm(f => ({ ...f, content: e.target.value }))}
                      placeholder="详细描述设定内容..."
                      rows={6}
                    />
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>备注</label>
                    <textarea
                      className={css.formTextarea}
                      value={loreForm.notes}
                      onChange={e => setLoreForm(f => ({ ...f, notes: e.target.value }))}
                      placeholder="其他备注..."
                      rows={2}
                    />
                  </div>
                </div>
              )}

              {/* Foreshadowing Form */}
              {activeTab === 'foreshadowing' && (
                <div className={css.formGrid}>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>伏笔描述 *</label>
                    <textarea
                      className={css.formTextarea}
                      value={foreForm.description}
                      onChange={e => setForeForm(f => ({ ...f, description: e.target.value }))}
                      placeholder="描述这个伏笔..."
                      rows={3}
                      autoFocus
                    />
                  </div>
                  <div className={css.formRow}>
                    <div className={css.formGroup}>
                      <label className={css.formLabel}>埋下章节</label>
                      <input
                        className={css.formInput}
                        value={foreForm.chapterPlanted}
                        onChange={e => setForeForm(f => ({ ...f, chapterPlanted: e.target.value }))}
                        placeholder="例如: 5"
                      />
                    </div>
                    <div className={css.formGroup}>
                      <label className={css.formLabel}>目标回收章节</label>
                      <input
                        className={css.formInput}
                        value={foreForm.targetChapter}
                        onChange={e => setForeForm(f => ({ ...f, targetChapter: e.target.value }))}
                        placeholder="例如: 20"
                      />
                    </div>
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>状态</label>
                    <select
                      className={css.formSelect}
                      value={foreForm.status}
                      onChange={e => setForeForm(f => ({ ...f, status: e.target.value }))}
                    >
                      {FORESHADOWING_STATUS.map(s => (
                        <option key={s.id} value={s.id}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className={css.formGroup}>
                    <label className={css.formLabel}>备注</label>
                    <textarea
                      className={css.formTextarea}
                      value={foreForm.notes}
                      onChange={e => setForeForm(f => ({ ...f, notes: e.target.value }))}
                      placeholder="其他备注..."
                      rows={2}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className={css.modalFooter}>
              <button className={css.btnGhost} onClick={() => setShowModal(false)}>取消</button>
              <button
                className={css.btnPrimary}
                onClick={() => {
                  if (activeTab === 'characters') saveCharacter();
                  if (activeTab === 'locations') saveLocation();
                  if (activeTab === 'events') saveEvent();
                  if (activeTab === 'lore') saveLore();
                  if (activeTab === 'foreshadowing') saveFore();
                }}
                disabled={
                  (activeTab === 'characters' && !charForm.name.trim()) ||
                  (activeTab === 'locations' && !locForm.name.trim()) ||
                  (activeTab === 'events' && !eventForm.name.trim()) ||
                  (activeTab === 'lore' && !loreForm.title.trim()) ||
                  (activeTab === 'foreshadowing' && !foreForm.description.trim())
                }
              >
                {modalMode === 'edit' ? '保存' : '创建'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// Small helper icon component
function TargetIcon({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  );
}
