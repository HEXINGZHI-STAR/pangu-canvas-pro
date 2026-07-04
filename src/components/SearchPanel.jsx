import { useState, useEffect } from 'react'
import { Search, ExternalLink, Copy, Check, Loader2, BookOpen, History, Trash2, Bookmark, BookmarkCheck, Eye, X } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'
import styles from './SearchPanel.module.css'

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
    <div className={styles.searchPanel}>
      <div className={styles.searchPanelHeader}>
        <div className="flex items-center gap-2">
          <BookOpen size={18} />
          <span className="font-medium">资料库</span>
        </div>
        <button onClick={onClose} className={styles.searchCloseBtn}>
          ✕
        </button>
      </div>

      <div className={styles.searchInputWrapper}>
        <Search size={16} className={styles.searchIcon} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="搜索写作资料..."
          className={styles.searchInput}
        />
        <button
          onClick={handleSearch}
          disabled={!query.trim() || isSearching}
          className={styles.searchBtn}
        >
          {isSearching ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            '搜索'
          )}
        </button>
      </div>

      <div className={styles.searchTabs}>
        <button
          className={`${styles.searchTab} ${activeTab === 'search' ? styles.searchTabActive : ''}`}
          onClick={() => setActiveTab('search')}
        >
          <Search size={14} />
          <span>搜索</span>
        </button>
        <button
          className={`${styles.searchTab} ${activeTab === 'history' ? styles.searchTabActive : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <History size={14} />
          <span>历史</span>
        </button>
        <button
          className={`${styles.searchTab} ${activeTab === 'favorites' ? styles.searchTabActive : ''}`}
          onClick={() => setActiveTab('favorites')}
        >
          <Bookmark size={14} />
          <span>收藏</span>
        </button>
      </div>

      <div className={styles.searchResults}>
        {activeTab === 'search' && (
          <>
            {results.length === 0 ? (
              <div className={styles.searchEmpty}>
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
              <div className={styles.searchResultsList}>
                {results.map((result, index) => (
                  <div
                    key={index}
                    className={`${styles.searchResultItem} ${selectedResult === index ? styles.selected : ''}`}
                    onClick={() => setSelectedResult(index)}
                  >
                    <div className={styles.searchResultHeader}>
                      <h4 className={styles.searchResultTitle}>{result.title}</h4>
                      <div className={styles.searchResultHeaderRight}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleFavorite(result)
                          }}
                          className={styles.searchActionBtn}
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
                          className={styles.searchResultLink}
                        >
                          <ExternalLink size={12} />
                        </a>
                      </div>
                    </div>
                    <p className={styles.searchResultSummary}>{result.summary}</p>
                    <div className={styles.searchResultFooter}>
                      <span className={styles.searchResultSource}>{result.source}</span>
                      <div className={styles.searchResultActions}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleCopy(result.summary, index)
                          }}
                          className={styles.searchActionBtn}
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
                          className={`${styles.searchActionBtn} ${styles.searchActionInsert}`}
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
          <div className={styles.searchHistory}>
            {searchHistory.length === 0 ? (
              <div className={styles.searchEmpty}>
                <History size={32} className="mx-auto mb-2 opacity-50" />
                <p>暂无搜索历史</p>
              </div>
            ) : (
              <>
                <div className={styles.searchHistoryHeader}>
                  <span>搜索历史</span>
                  <button className={styles.searchHistoryClear} onClick={clearHistory}>
                    <Trash2 size={12} />
                  </button>
                </div>
                <div className={styles.searchHistoryList}>
                  {searchHistory.map((item, idx) => (
                    <button
                      key={idx}
                      className={styles.searchHistoryItem}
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
          <div className={styles.searchFavorites}>
            {favorites.length === 0 ? (
              <div className={styles.searchEmpty}>
                <Bookmark size={32} className="mx-auto mb-2 opacity-50" />
                <p>暂无收藏资料</p>
              </div>
            ) : (
              <div className={styles.searchResultsList}>
                {favorites.map((result, index) => (
                  <div
                    key={index}
                    className={`${styles.searchResultItem} ${selectedResult === index ? styles.selected : ''}`}
                    onClick={() => setSelectedResult(index)}
                  >
                    <div className={styles.searchResultHeader}>
                      <h4 className={styles.searchResultTitle}>{result.title}</h4>
                      <div className={styles.searchResultHeaderRight}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleFavorite(result)
                          }}
                          className={styles.searchActionBtn}
                          title="取消收藏"
                        >
                          <BookmarkCheck size={12} className="text-yellow-500" />
                        </button>
                        <a
                          href={result.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.searchResultLink}
                        >
                          <ExternalLink size={12} />
                        </a>
                      </div>
                    </div>
                    <p className={styles.searchResultSummary}>{result.summary}</p>
                    <div className={styles.searchResultFooter}>
                      <span className={styles.searchResultSource}>{result.source}</span>
                      <div className={styles.searchResultActions}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleCopy(result.summary, index)
                          }}
                          className={styles.searchActionBtn}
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
                          className={`${styles.searchActionBtn} ${styles.searchActionInsert}`}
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
        <div className={styles.searchPreviewOverlay} onClick={() => setPreviewUrl(null)}>
          <div className={styles.searchPreview} onClick={(e) => e.stopPropagation()}>
            <div className={styles.searchPreviewHeader}>
              <span>网页预览</span>
              <button onClick={() => setPreviewUrl(null)}>
                <X size={14} />
              </button>
            </div>
            <iframe src={previewUrl} className={styles.searchPreviewIframe} title="预览" />
          </div>
        </div>
      )}
    </div>
  )
}
