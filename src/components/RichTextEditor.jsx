import { useState, useEffect } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { TextStyle } from '@tiptap/extension-text-style'
import { Bold, Italic, Underline, List, ListOrdered, Quote, Heading1, Heading2, Sparkles, Loader2, ChevronDown } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'
import './RichTextEditor.css'

const CONTINUE_STYLES = ['续写', '扩写', '换写法', '反转', '高潮']

export default function RichTextEditor({ content, onChange, placeholder = '开始写作...', height = '500px', toast = () => {} }) {
  const [isContinuing, setIsContinuing] = useState(false)
  const [continueStyle, setContinueStyle] = useState('续写')
  const [showStyleMenu, setShowStyleMenu] = useState(false)

  const editor = useEditor({
    extensions: [
      StarterKit,
      TextStyle.configure({ multicolor: true }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
  })

  // 同步外部 content 变化（如 AI 插入）
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content, false)
    }
  }, [content, editor])

  const handleContinue = async () => {
    if (!editor) return
    const textContent = editor.getText()
    if (!textContent.trim()) {
      toast?.('请先输入一些内容', 'warning')
      return
    }

    setIsContinuing(true)
    setShowStyleMenu(false)

    try {
      const response = await fetch(API_ENDPOINTS.CONTINUE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textContent,
          style: continueStyle,
          max_length: 500,
          temperature: 0.7,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        editor.chain().focus().insertContent(data.content).run()
        onChange(editor.getHTML())
        toast?.(`AI续写完成`, 'success')
      } else {
        const error = await response.json()
        toast?.(error.detail || '续写失败', 'error')
      }
    } catch (error) {
      toast?.('网络错误，请重试', 'error')
    } finally {
      setIsContinuing(false)
    }
  }

  if (!editor) {
    return null
  }

  return (
    <div className="tiptap-editor-wrapper">
      <div className="tiptap-toolbar">
        <button
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`tiptap-btn ${editor.isActive('bold') ? 'tiptap-btn-active' : ''}`}
          title="加粗"
        >
          <Bold size={14} />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`tiptap-btn ${editor.isActive('italic') ? 'tiptap-btn-active' : ''}`}
          title="斜体"
        >
          <Italic size={14} />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`tiptap-btn ${editor.isActive('underline') ? 'tiptap-btn-active' : ''}`}
          title="下划线"
        >
          <Underline size={14} />
        </button>
        <div className="tiptap-divider" />
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={`tiptap-btn ${editor.isActive('heading', { level: 1 }) ? 'tiptap-btn-active' : ''}`}
          title="标题1"
        >
          <Heading1 size={14} />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`tiptap-btn ${editor.isActive('heading', { level: 2 }) ? 'tiptap-btn-active' : ''}`}
          title="标题2"
        >
          <Heading2 size={14} />
        </button>
        <div className="tiptap-divider" />
        <button
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`tiptap-btn ${editor.isActive('bulletList') ? 'tiptap-btn-active' : ''}`}
          title="无序列表"
        >
          <List size={14} />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`tiptap-btn ${editor.isActive('orderedList') ? 'tiptap-btn-active' : ''}`}
          title="有序列表"
        >
          <ListOrdered size={14} />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`tiptap-btn ${editor.isActive('blockquote') ? 'tiptap-btn-active' : ''}`}
          title="引用"
        >
          <Quote size={14} />
        </button>
        <div className="tiptap-divider" />
        <div className="tiptap-dropdown">
          <button
            onClick={() => setShowStyleMenu(!showStyleMenu)}
            className="tiptap-btn tiptap-btn-primary"
            title="AI续写"
            disabled={isContinuing}
          >
            {isContinuing ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Sparkles size={14} />
            )}
            <span className="ml-1">AI续写</span>
            <ChevronDown size={12} className="ml-1" />
          </button>
          {showStyleMenu && (
            <div className="tiptap-dropdown-menu">
              {CONTINUE_STYLES.map((style) => (
                <button
                  key={style}
                  onClick={() => {
                    setContinueStyle(style)
                    setShowStyleMenu(false)
                  }}
                  className={`dropdown-item ${continueStyle === style ? 'dropdown-item-active' : ''}`}
                >
                  {style}
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          onClick={handleContinue}
          className="tiptap-btn tiptap-btn-success"
          title="开始续写"
          disabled={isContinuing}
        >
          {isContinuing ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <span>开始</span>
          )}
        </button>
      </div>
      <div className="tiptap-editor" style={{ height }}>
        <EditorContent editor={editor} className="tiptap-content" />
      </div>
    </div>
  )
}