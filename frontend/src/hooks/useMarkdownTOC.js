import { useState, useEffect } from 'react'


/**
 * 提取 Markdown 标题生成目录结构
 * @param {string} markdownContent 
 * @returns {Array} 树形目录结构
 */
export function useMarkdownTOC(markdownContent) {
  const [toc, setToc] = useState([])

  useEffect(() => {
    if (!markdownContent) {
      setToc([])
      return
    }

    const headingRegex = /^(#{1,6})\s+(.+)$/gm
    const headings = []
    let match

    // 1. 提取所有标题
    while ((match = headingRegex.exec(markdownContent)) !== null) {
      headings.push({
        level: match[1].length,
        text: match[2].trim(),
        // 生成唯一 ID，用于锚点跳转
        // 实际渲染时，需要给 h1-h6 标签也加上这个 id
        slug: `heading-${headings.length}-${Date.now()}` 
      })
    }

    if (headings.length === 0) {
      setToc([])
      return
    }

    // 2. 构建树形结构
    const root = { children: [] }
    const stack = [root] // 栈用于追踪当前的父级链

    headings.forEach(heading => {
      const node = {
        ...heading,
        children: []
      }

      // 找到当前标题的正确父级
      // 栈底是 root (level 0)，栈顶是最近的父级
      // 如果当前标题级别 <= 栈顶标题级别，说明栈顶不是父级，出栈
      // 注意：root 实际上没有 level，所以这里 stack[stack.length - 1].level 可能会 check
      // 我们假设 root level 是 0
      while (
        stack.length > 1 && 
        stack[stack.length - 1].level >= heading.level
      ) {
        stack.pop()
      }

      // 将当前节点添加到父级的 children 中
      stack[stack.length - 1].children.push(node)
      
      // 将当前节点入栈，作为潜在的下一级标题的父级
      stack.push(node)
    })

    setToc(root.children)

  }, [markdownContent])

  return toc
}
