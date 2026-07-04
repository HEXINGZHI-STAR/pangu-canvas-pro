import { useState, useEffect } from 'react'
import { Search, ExternalLink, Copy, Check, Loader2, BookOpen, History, Trash2, Bookmark, BookmarkCheck, Eye, X } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

export default function SearchPanel({ onClose, onInsert }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const [selectedResult, setSelectedResult] = useState(null)
  const [copiedId, setCopiedId] = useState(null)
  const [searchHistory, setSearchHistory] = useState([])
  const [favorites, setFavorites] = useState([])
  const [previewUrl, setPreviewUrl] = useState(null)
  const [activeTab, setActiveTab] = useState('search')

  useEffect(() => {
    const savedHistory = localStorage.getItem('search_history')
    if (savedHistory) {
      try {
        setSearchHistory(JSON.parse(savedHistory))
      } catch (e) {
        setSearchHistory([])
      }
    }
    const savedFavorites = localStorage.getItem('search_favorites')
    if (savedFavorites) {
      try {
        setFavorites(JSON.parse(savedFavorites))
      } catch (e) {
        setFavorites([])
      }
    }
  }, [])

  const saveHistory = (q) => {
    const newHistory = [q, ...searchHistory.filter(h => h !== q)].slice(0, 15)
    setSearchHistory(newHistory)
    localStorage.setItem('search_history', JSON.stringify(newHistory))
  }

  const clearHistory = () => {
    setSearchHistory([])
    localStorage.removeItem('search_history')
  }

  const toggleFavorite = (result) => {
    const isFavorited = favorites.some(f => f.url === result.url)
    if (isFavorited) {
      const newFavorites = favorites.filter(f => f.url !== result.url)
      setFavorites(newFavorites)
      localStorage.setItem('search_favorites', JSON.stringify(newFavorites))
    } else {
      const newFavorites = [...favorites, result]
      setFavorites(newFavorites)
      localStorage.setItem('search_favorites', JSON.stringify(newFavorites))
    }
  }

  const isFavorited = (url) => favorites.some(f => f.url === url)

  const handleSearch = async () => {
    if (!query.trim()) return

    saveHistory(query.trim())
    setIsSearching(true)
    setActiveTab('search')
    try {
      const response = await fetch(API_ENDPOINTS.SEARCH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim(), max_results: 10 }),
      })

      if (response.ok) {
        const data = await response.json()
        setResults(data.results || [])
      } else {
        const error = await response.json()
        console.error('搜索失败:', error.detail)
      }
    } catch (error) {
      console.error('网络错误:', error)
    } finally {
      setIsSearching(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleInsert = (text) => {
    onInsert?.(text)
  }

  return (
    <div className="search-panel">
      <div className="search-panel-header">
        <div className="flex items-center gap-2">
          <BookOpen size={18} />
          <span className="font-medium">资料库</span>
        </div>
        <button onClick={onClose} className="search-close-btn">
          ✕
        </button>
      </div>

      <div className="search-input-wrapper">
        <Search size={16} className="search-icon" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="搜索写作资料..."
          className="search-input"
        />
        <button
          onClick={handleSearch}
          disabled={!query.trim() || isSearching}
          className="search-btn"
        >
          {isSearching ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            '搜索'
          )}
        </button>
      </div>

      <div className="search-tabs">
        <button
          className={`search-tab ${activeTab === 'search' ? 'search-tab-active' : ''}`}
          onClick={() => setActiveTab('search')}
        >
          <Search size={14} />
          <span>搜索</span>
        </button>
        <button
          className={`search-tab ${activeTab === 'history' ? 'search-tab-active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <History size={14} />
          <span>历史</span>
        </button>
        <button
          className={`search-tab ${activeTab === 'favorites' ? 'search-tab-active' : ''}`}
          onClick={() => setActiveTab('favorites')}
        >
          <Bookmark size={14} />
          <span>收藏</span>
        </button>
      </div>

      <div className="search-results">
        {activeTab === 'search' && (
          <>
            {results.length === 0 ? (
              <div className="search-empty">
                {isSearching ? (
                  <Loader2 size={24} className="animate-spin mx-auto mb-2" />
                ) : (
                  <>
                    <Search size={32} className="mx-auto mb-2 opacity-50" />
                    <p>输入关键词搜索资料</p>
                  </>
                )}
              </div>
            ) : (
              <div className="search-results-list">
                {results.map((result, index) => (
                  <div
                    key={index}
                    className={`search-result-item ${selectedResult === index ? 'selected' : ''}`}
                    onClick={() => setSelectedResult(index)}
                  >
                    <div className="search-result-header">
                      <h4 className="search-result-title">{result.title}</h4>
                      <div className="search-result-header-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleFavorite(result)
                          }}
                          className="search-action-btn"
                          title={isFavorited(result.url) ? '取消收藏' : '收藏'}
                        >
                          {isFavorited(result.url) ? (
                            <BookmarkCheck size={12} className="text-yellow-500" />
                          ) : (
                            <Bookmark size={12} />
                          )}
                        </button>
                        <a
                          href={result.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="search-result-link"
                        >
                          <ExternalLink size={12} />
                        </a>
                      </div>
                    </div>
                    <p className="search-result-summary">{result.summary}</p>
                    <div className="search-result-footer">
                      <span className="search-result-source">{result.source}</span>
                      <div className="search-result-actions">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleCopy(result.summary, index)
                          }}
                          className="search-action-btn"
                          title="复制摘要"
                        >
                          {copiedId === index ? (
                            <Check size={12} />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleInsert(result.summary)
                          }}
                          className="search-action-btn search-action-insert"
                          title="插入到文档"
                        >
                          插入
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'history' && (
          <div className="search-history">
            {searchHistory.length === 0 ? (
              <div className="search-empty">
                <History size={32} className="mx-auto mb-2 opacity-50" />
                <p>暂无搜索历史</p>
              </div>
            ) : (
              <>
                <div className="search-history-header">
                  <span>搜索历史</span>
                  <button className="search-history-clear" onClick={clearHistory}>
                    <Trash2 size={12} />
                  </button>
                </div>
                <div className="search-history-list">
                  {searchHistory.map((item, idx) => (
                    <button
                      key={idx}
                      className="search-history-item"
                      onClick={() => {
                        setQuery(item)
                        handleSearch()
                      }}
                    >
                      <Search size={12} />
                      {item}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'favorites' && (
          <div className="search-favorites">
            {favorites.length === 0 ? (
              <div className="search-empty">
                <Bookmark size={32} className="mx-auto mb-2 opacity-50" />
                <p>暂无收藏资料</p>
              </div>
            ) : (
              <div className="search-results-list">
                {favorites.map((result, index) => (
                  <div
                    key={index}
                    className={`search-result-item ${selectedResult === index ? 'selected' : ''}`}
                    onClick={() => setSelectedResult(index)}
                  >
                    <div className="search-result-header">
                      <h4 className="search-result-title">{result.title}</h4>
                      <div className="search-result-header-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleFavorite(result)
                          }}
                          className="search-action-btn"
                          title="取消收藏"
                        >
                          <BookmarkCheck size={12} className="text-yellow-500" />
                        </button>
                        <a
                          href={result.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="search-result-link"
                        >
                          <ExternalLink size={12} />
                        </a>
                      </div>
                    </div>
                    <p className="search-result-summary">{result.summary}</p>
                    <div className="search-result-footer">
                      <span className="search-result-source">{result.source}</span>
                      <div className="search-result-actions">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleCopy(result.summary, index)
                          }}
                          className="search-action-btn"
                          title="复制摘要"
                        >
                          {copiedId === index ? (
                            <Check size={12} />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleInsert(result.summary)
                          }}
                          className="search-action-btn search-action-insert"
                          title="插入到文档"
                        >
                          插入
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {previewUrl && (
        <div className="search-preview-overlay" onClick={() => setPreviewUrl(null)}>
          <div className="search-preview" onClick={(e) => e.stopPropagation()}>
            <div className="search-preview-header">
              <span>网页预览</span>
              <button onClick={() => setPreviewUrl(null)}>
                <X size={14} />
              </button>
            </div>
            <iframe src={previewUrl} className="search-preview-iframe" title="预览" />
          </div>
        </div>
      )}
    </div>
  )
}
