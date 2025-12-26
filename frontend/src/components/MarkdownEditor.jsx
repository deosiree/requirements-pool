import MDEditor from '@uiw/react-md-editor'
import '@uiw/react-md-editor/markdown-editor.css'
import ReactMarkdown from 'react-markdown'

/**
 * Markdown 编辑器组件
 * 支持编辑和预览模式
 */
function MarkdownEditor({ value, onChange, mode = 'edit' }) {
  // 编辑模式
  if (mode === 'edit' && onChange) {
    return (
      <div data-color-mode="light">
        <MDEditor
          value={value || ''}
          onChange={onChange}
          preview="edit"
          height={400}
        />
      </div>
    )
  }

  // 查看模式（只读）
  return (
    <div style={{ padding: '16px', border: '1px solid #d9d9d9', borderRadius: '4px', minHeight: '100px' }}>
      <ReactMarkdown>{value || ''}</ReactMarkdown>
    </div>
  )
}

export default MarkdownEditor

