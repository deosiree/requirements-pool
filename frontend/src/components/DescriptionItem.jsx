import { useState, useEffect, memo, useCallback } from 'react'
import { Card, Input, Button, Spin, message, Popconfirm } from 'antd'
import { DeleteOutlined, EditOutlined } from '@ant-design/icons'
import MarkdownEditor from './MarkdownEditor'

/**
 * 描述项组件
 * 支持懒加载、标题编辑、折叠/展开、删除操作
 */
const DescriptionItem = memo(function DescriptionItem({
  item, // 描述项元数据 { id, title, filePath }
  requirementId,
  isExpanded,
  onToggleExpand,
  onDelete,
  onUpdateTitle,
  onUpdateContent,
  loadDescriptionContent, // 懒加载函数
  isLoading, // 是否正在加载
  canDelete = true, // 是否可以删除（至少保留一个）
  isEditMode = false, // 是否处于编辑模式
  defaultEditing = false, // 是否默认进入编辑态
  onEditingChange // 编辑态变化回调 (descId, isEditing)
}) {
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleValue, setTitleValue] = useState(item.title)
  const [content, setContent] = useState(null) // 懒加载的内容
  const [editingContent, setEditingContent] = useState(false)
  const [contentValue, setContentValue] = useState('')

  // 当标题更新时，同步本地状态
  useEffect(() => {
    setTitleValue(item.title)
  }, [item.title])

  // 懒加载内容：当展开时加载内容
  useEffect(() => {
    // 确保item.id存在且有效
    if (isExpanded && !content && !isLoading && loadDescriptionContent && item.id) {
      loadDescriptionContent(item.id).then((loadedContent) => {
        if (loadedContent) {
          setContent(loadedContent.content || '')
          setContentValue(loadedContent.content || '')
        }
      }).catch((error) => {
        // 静默处理错误，避免重复弹窗（错误已在loadDescriptionContent中处理）
        console.error('加载描述项内容失败:', error)
      })
    }
  }, [isExpanded, item.id, content, isLoading, loadDescriptionContent])

  // 处理默认编辑态：新创建的描述项自动进入编辑态
  useEffect(() => {
    if (defaultEditing && isExpanded && !editingContent && !isLoading) {
      // 确保内容已加载（如果是新创建的，content可能为空，但contentValue应该已初始化）
      setEditingContent(true)
    }
  }, [defaultEditing, isExpanded, editingContent, isLoading])

  // 内容编辑态变化时通知父组件（只跟踪内容编辑态，不跟踪标题编辑态）
  useEffect(() => {
    if (onEditingChange) {
      onEditingChange(item.id, editingContent)
    }
  }, [editingContent, item.id, onEditingChange])

  // 处理标题编辑
  const handleTitleEdit = useCallback(() => {
    if (!isEditMode) return
    setEditingTitle(true)
  }, [isEditMode])

  const handleTitleSave = useCallback(async () => {
    if (titleValue.trim() === '') {
      message.warning('标题不能为空')
      return
    }
    if (titleValue !== item.title && onUpdateTitle) {
      try {
        await onUpdateTitle(item.id, titleValue)
        message.success('标题更新成功')
      } catch (error) {
        message.error('标题更新失败')
        setTitleValue(item.title) // 恢复原值
      }
    }
    setEditingTitle(false)
  }, [titleValue, item.title, item.id, onUpdateTitle])

  const handleTitleCancel = useCallback(() => {
    setTitleValue(item.title)
    setEditingTitle(false)
  }, [item.title])

  // 处理内容编辑
  const handleContentEdit = useCallback(() => {
    if (!isEditMode) return
    
    // 如果未展开，先展开内容区域
    if (!isExpanded && onToggleExpand) {
      onToggleExpand()
    }
    
    // 设置编辑态
    // 注意：如果内容未加载，content可能为空，需要等待加载完成
    // 但为了用户体验，先设置编辑态，内容加载后会自动更新
    setEditingContent(true)
    // 确保contentValue与content同步（如果content已加载）
    if (content !== null && contentValue !== content) {
      setContentValue(content)
    }
  }, [isEditMode, isExpanded, onToggleExpand, content, contentValue])

  const handleContentSave = useCallback(async () => {
    if (onUpdateContent) {
      try {
        await onUpdateContent(item.id, contentValue)
        setContent(contentValue)
        message.success('内容更新成功')
      } catch (error) {
        message.error('内容更新失败')
      }
    }
    setEditingContent(false)
  }, [item.id, contentValue, onUpdateContent])

  const handleContentCancel = useCallback(() => {
    setContentValue(content || '')
    setEditingContent(false)
  }, [content])

  // 处理内容变化：使用 useCallback 包装，添加值比较避免不必要的更新
  const handleContentChange = useCallback((newValue) => {
    if (newValue !== contentValue) {
      setContentValue(newValue)
    }
  }, [contentValue])

  // 处理删除
  const handleDelete = useCallback(async () => {
    if (onDelete) {
      try {
        await onDelete(item.id)
        message.success('删除成功')
      } catch (error) {
        message.error('删除失败：' + (error.message || '未知错误'))
      }
    }
  }, [item.id, onDelete])

  return (
    <Card
      style={{ marginBottom: '16px' }}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* 左侧：标题 */}
          <div style={{ flex: 1 }}>
            {editingTitle ? (
              <div>
                <Input
                  value={titleValue}
                  onChange={(e) => setTitleValue(e.target.value)}
                  onPressEnter={handleTitleSave}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      handleTitleCancel()
                    }
                  }}
                  autoFocus
                  style={{ width: '100%' }}
                />
                <div style={{ marginTop: '8px', display: 'flex', gap: '8px' }}>
                  <Button size="small" onClick={handleTitleSave}>保存</Button>
                  <Button size="small" onClick={handleTitleCancel}>取消</Button>
                </div>
              </div>
            ) : (
              <span
                style={{ cursor: isEditMode ? 'pointer' : 'default', display: 'block' }}
                onClick={handleTitleEdit}
                onDoubleClick={handleTitleEdit}
                title={isEditMode ? '双击编辑标题' : ''}
              >
                {item.title}
              </span>
            )}
          </div>
          {/* 中间：折叠/展开 */}
          <Button
            type="link"
            onClick={onToggleExpand}
            style={{ padding: 0, flexShrink: 0 }}
          >
            {isExpanded ? '收起' : '展开'}
          </Button>
          {/* 右侧：编辑、删除 */}
          {isEditMode && (
            <>
              {editingContent ? (
                <>
                  <Button
                    type="link"
                    onClick={handleContentCancel}
                    style={{ padding: 0, flexShrink: 0 }}
                  >
                    取消
                  </Button>
                  <Button
                    type="link"
                    onClick={handleContentSave}
                    style={{ padding: 0, flexShrink: 0 }}
                  >
                    保存
                  </Button>
                </>
              ) : (
                <Button
                  type="link"
                  icon={<EditOutlined />}
                  onClick={handleContentEdit}
                  style={{ padding: 0, flexShrink: 0 }}
                >
                  编辑
                </Button>
              )}
              <Popconfirm
                title="确定要删除这个描述项吗？"
                onConfirm={handleDelete}
                okText="确定"
                cancelText="取消"
                disabled={!canDelete}
              >
                <Button
                  type="link"
                  danger
                  icon={<DeleteOutlined />}
                  disabled={!canDelete}
                  title={!canDelete ? '至少需要保留一个描述项' : '删除描述项'}
                  style={{ padding: 0, flexShrink: 0 }}
                />
              </Popconfirm>
            </>
          )}
        </div>
      }
    >
      {isExpanded && (
        <div style={{ maxHeight: '70vh', overflowY: 'auto', padding: '8px 0' }}>
          {isLoading ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <Spin size="large" />
            </div>
          ) : (
            <>
              {editingContent ? (
                <div>
                  <MarkdownEditor
                    value={contentValue}
                    onChange={handleContentChange}
                    mode="edit"
                  />
                </div>
              ) : (
                <div>
                  <MarkdownEditor
                    value={content || ''}
                    mode="view"
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}
    </Card>
  )
})

export default DescriptionItem

