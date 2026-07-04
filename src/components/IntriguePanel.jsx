import React, { useState, useEffect } from 'react'
import { Network, UserPlus, Link, Lightbulb, RefreshCw, ChevronRight } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

export default function IntriguePanel({ chapterContent, chapterNum, onClose, toast }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [network, setNetwork] = useState(null)
  const [tab, setTab] = useState('players') // players / network / generate
  const [newPlayer, setNewPlayer] = useState({ name: '', power: 50, goal: '', hidden_goal: '', weakness: '' })
  const [relation, setRelation] = useState({ a: '', b: '', relation: 'ally' })
  const [eventResult, setEventResult] = useState(null)
  const [protagonist, setProtagonist] = useState('沈夜')

  const loadNetwork = async () => {
    setLoading(true); setError(null)
    try {
      const resp = await fetch(API_ENDPOINTS.ENGINE_INTRIGUE_NETWORK)
      if (!resp.ok) throw new Error((await resp.json()).detail || '请求失败')
      const data = await resp.json()
      setNetwork(data)
    } catch (e) {
      setError(e.message)
    } finally { setLoading(false) }
  }

  useEffect(() => { loadNetwork() }, [])

  const addPlayer = async () => {
    if (!newPlayer.name) { toast?.('请输入角色名', 'warning'); return }
    try {
      const resp = await fetch(API_ENDPOINTS.ENGINE_INTRIGUE_ADD_PLAYER, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPlayer),
      })
      if (!resp.ok) throw new Error('添加失败')
      setNewPlayer({ name: '', power: 50, goal: '', hidden_goal: '', weakness: '' })
      loadNetwork()
      toast?.('玩家已添加', 'success')
    } catch (e) { toast?.(e.message, 'error') }
  }

  const setPlayerRelation = async () => {
    if (!relation.a || !relation.b) { toast?.('请选择双方角色', 'warning'); return }
    try {
      const resp = await fetch(API_ENDPOINTS.ENGINE_INTRIGUE_RELATION, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(relation),
      })
      if (!resp.ok) throw new Error('设置失败')
      setRelation({ a: '', b: '', relation: 'ally' })
      loadNetwork()
      toast?.('关系已更新', 'success')
    } catch (e) { toast?.(e.message, 'error') }
  }

  const generateIntrigue = async () => {
    setLoading(true)
    try {
      const resp = await fetch(API_ENDPOINTS.ENGINE_INTRIGUE_GENERATE, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapter_num: chapterNum || 1, protagonist }),
      })
      if (!resp.ok) throw new Error((await resp.json()).detail || '请求失败')
      const data = await resp.json()
      setEventResult(data)
    } catch (e) {
      setError(e.message); toast?.(e.message, 'error')
    } finally { setLoading(false) }
  }

  const eventTypeLabels = {
    betrayal: '背叛', revelation: '揭露', alliance: '联盟', confrontation: '对峙',
  }

  return (
    <div className="ir-panel">
      <div className="ir-header">
        <h3><Network size={14} /> 权谋引擎</h3>
        <button className="ir-close-btn" onClick={onClose}>×</button>
      </div>
      <div className="ir-body">
        <div className="ir-tabs">
          {['players', 'network', 'generate'].map(t => (
            <button key={t} className={`ir-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
              {t === 'players' ? '👥 势力' : t === 'network' ? '🔍 网络' : '⚡ 事件'}
            </button>
          ))}
        </div>

        {error && <div className="ir-error">❌ {error}</div>}

        {tab === 'players' && (
          <div className="ir-tab-content">
            <div className="ir-add-form">
              <input className="ir-input" placeholder="角色名" value={newPlayer.name}
                onChange={e => setNewPlayer({ ...newPlayer, name: e.target.value })} />
              <input className="ir-input-short" type="number" placeholder="权力值" value={newPlayer.power}
                onChange={e => setNewPlayer({ ...newPlayer, power: Number(e.target.value) })} min={1} max={100} />
              <input className="ir-input" placeholder="公开目标" value={newPlayer.goal}
                onChange={e => setNewPlayer({ ...newPlayer, goal: e.target.value })} />
              <input className="ir-input" placeholder="隐藏目标" value={newPlayer.hidden_goal}
                onChange={e => setNewPlayer({ ...newPlayer, hidden_goal: e.target.value })} />
              <input className="ir-input" placeholder="致命弱点" value={newPlayer.weakness}
                onChange={e => setNewPlayer({ ...newPlayer, weakness: e.target.value })} />
              <button className="ir-add-btn" onClick={addPlayer}><UserPlus size={12} /> 添加</button>
            </div>

            <div className="ir-rel-form">
              <select className="ir-select" value={relation.a} onChange={e => setRelation({ ...relation, a: e.target.value })}>
                <option value="">角色A</option>
                {network?.players?.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
              </select>
              <select className="ir-select-short" value={relation.relation} onChange={e => setRelation({ ...relation, relation: e.target.value })}>
                <option value="ally">盟友</option><option value="enemy">敌人</option>
              </select>
              <select className="ir-select" value={relation.b} onChange={e => setRelation({ ...relation, b: e.target.value })}>
                <option value="">角色B</option>
                {network?.players?.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
              </select>
              <button className="ir-link-btn" onClick={setPlayerRelation}><Link size={12} /></button>
            </div>

            {network?.players?.length > 0 ? (
              <div className="ir-player-list">
                {network.players.map(p => (
                  <div key={p.name} className="ir-player-card">
                    <div className="ir-player-header">
                      <span className="ir-player-name">{p.name}</span>
                      <span className="ir-player-power" style={{ color: p.power > 70 ? '#dc2626' : p.power > 40 ? '#f59e0b' : '#6b7280' }}>
                        权力{p.power}
                      </span>
                    </div>
                    <div className="ir-player-info">
                      <span>🎯 {p.goal || '无'}</span>
                      {p.hidden_goal && <span className="ir-hidden">🕵️ {p.hidden_goal}</span>}
                    </div>
                    <div className="ir-player-tags">
                      {p.allies?.map(a => <span key={a} className="ir-tag-ally">🤝 {a}</span>)}
                      {p.enemies?.map(e => <span key={e} className="ir-tag-enemy">⚔️ {e}</span>)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="ir-empty"><p>暂无玩家，添加角色开始构建权谋网络</p></div>
            )}
          </div>
        )}

        {tab === 'network' && (
          <div className="ir-tab-content">
            <button className="ir-refresh-btn" onClick={loadNetwork}><RefreshCw size={12} /> 刷新</button>
            {network?.structure ? (
              <div className="ir-net-section">
                <div className="ir-net-title">权力格局</div>
                <div className="ir-net-grid">
                  <div className="ir-net-item"><span>顶级权力者</span><strong>{network.structure.top_power || '无'}</strong></div>
                  <div className="ir-net-item"><span>权力差距</span><strong>{network.structure.power_gap}</strong></div>
                  <div className="ir-net-item"><span>联盟数</span><strong>{network.structure.alliance_count}</strong></div>
                  <div className="ir-net-item"><span>冲突数</span><strong>{network.structure.conflict_count}</strong></div>
                </div>
              </div>
            ) : <div className="ir-empty"><p>暂无网络数据</p></div>}

            {network?.clues?.length > 0 && (
              <div className="ir-net-section">
                <div className="ir-net-title">线索 ({network.unresolved_clues} 未解决)</div>
                {network.clues.map(c => (
                  <div key={c.id} className={`ir-clue-card ${c.resolved ? 'ir-clue-done' : ''}`}>
                    <div className="ir-clue-header">
                      <span className="ir-clue-id">{c.id}</span>
                      <span className="ir-clue-rel">{Math.round(c.reliability * 100)}%</span>
                    </div>
                    <div className="ir-clue-desc">{c.description}</div>
                    <div className="ir-clue-meta"><ChevronRight size={10} /> {c.points_to}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'generate' && (
          <div className="ir-tab-content">
            <div className="ir-gen-row">
              <label>主角</label>
              <input className="ir-input" value={protagonist} onChange={e => setProtagonist(e.target.value)} />
              <button className="ir-gen-btn" onClick={generateIntrigue} disabled={loading}>
                <Lightbulb size={14} /> {loading ? '生成中...' : '生成事件'}
              </button>
            </div>

            {eventResult?.event && (
              <div className="ir-event-card">
                <div className="ir-event-header">
                  <span className="ir-event-type">{eventTypeLabels[eventResult.event.type] || eventResult.event.type}</span>
                  <span className="ir-event-chapter">第{eventResult.event.chapter}章</span>
                </div>
                <p className="ir-event-desc">{eventResult.event.description}</p>
                <div className="ir-event-layers">
                  <div className="ir-public"><span>表面</span> {eventResult.event.public_version}</div>
                  <div className="ir-truth"><span>真相</span> {eventResult.event.truth}</div>
                </div>
                {eventResult.suggested_twist && (
                  <div className="ir-twist">🔄 建议反转：{eventResult.suggested_twist}</div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
