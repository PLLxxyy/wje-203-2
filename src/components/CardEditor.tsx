import React, { useState, useEffect, useRef } from 'react';
import { Card } from '../types';

interface Props {
  card: Card | null;
  allCards: Card[];
  onSave: (updates: Partial<Card>) => void;
  onDelete: () => void;
  onCreate: (title: string) => void;
  isNewCardMode: boolean;
  onCancelNew: () => void;
}

export default function CardEditor({
  card,
  allCards,
  onSave,
  onDelete,
  onCreate,
  isNewCardMode,
  onCancelNew,
}: Props) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [preview, setPreview] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState('');
  const contentRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (card) {
      setTitle(card.title);
      setContent(card.content);
      setTags([...card.tags]);
      setPreview(false);
    }
  }, [card?.id]);

  function handleSave() {
    if (card) {
      onSave({ title, content, tags });
    }
  }

  function handleAddTag() {
    const t = tagInput.trim();
    if (t && !tags.includes(t)) {
      setTags([...tags, t]);
    }
    setTagInput('');
  }

  function handleRemoveTag(tag: string) {
    setTags(tags.filter((t) => t !== tag));
  }

  function handleCreate() {
    if (newCardTitle.trim()) {
      onCreate(newCardTitle.trim());
      setNewCardTitle('');
    }
  }

  // Simple Markdown-to-HTML (bold, italic, code, headers, lists, links, [[wikilinks]])
  function renderMarkdown(md: string): string {
    let html = md
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // headers
    html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');

    // bold & italic
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

    // inline code
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // wikilinks
    html = html.replace(
      /\[\[([^\]]+)\]\]/g,
      '<span class="wikilink" data-title="$1">[[$1]]</span>'
    );

    // unordered list
    html = html.replace(/^[-*] (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');

    // ordered list
    html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');

    // paragraphs
    html = html.replace(/\n\n/g, '</p><p>');
    html = html.replace(/\n/g, '<br/>');
    html = '<p>' + html + '</p>';

    return html;
  }

  // Find backlinks: cards that link TO this card via [[title]]
  const backlinks = card
    ? allCards.filter(
        (c) => c.id !== card.id && c.content.includes(`[[${card.title}]]`)
      )
    : [];

  // All unique tags across all cards
  const allTags = Array.from(new Set(allCards.flatMap((c) => c.tags)));

  if (isNewCardMode) {
    return (
      <div className="card-editor">
        <div className="editor-header">
          <h3>新建笔记卡片</h3>
        </div>
        <div className="editor-body">
          <input
            className="input-title"
            placeholder="输入卡片标题..."
            value={newCardTitle}
            onChange={(e) => setNewCardTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate();
              if (e.key === 'Escape') onCancelNew();
            }}
            autoFocus
          />
          <div className="editor-actions" style={{ marginTop: 12 }}>
            <button className="btn-primary" onClick={handleCreate}>创建</button>
            <button className="btn-secondary" onClick={onCancelNew}>取消</button>
          </div>
        </div>
      </div>
    );
  }

  if (!card) {
    return (
      <div className="card-editor empty">
        <div className="empty-hint">
          <span className="empty-icon">📝</span>
          <p>选择左侧分类查看卡片，或点击"新建"创建笔记</p>
          <p className="hint-small">使用 [[标题]] 语法创建双向链接</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card-editor">
      <div className="editor-header">
        <input
          className="input-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={handleSave}
          placeholder="卡片标题"
        />
        <div className="editor-header-actions">
          <button
            className={`btn-toggle ${preview ? 'active' : ''}`}
            onClick={() => setPreview(!preview)}
          >
            {preview ? '编辑' : '预览'}
          </button>
          <button className="btn-danger" onClick={onDelete}>删除</button>
        </div>
      </div>

      <div className="editor-tags">
        {tags.map((tag) => (
          <span key={tag} className="tag">
            {tag}
            <button className="tag-remove" onClick={() => handleRemoveTag(tag)}>×</button>
          </span>
        ))}
        <input
          className="tag-input"
          placeholder="添加标签..."
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); handleAddTag(); }
          }}
          onBlur={handleAddTag}
          list="tag-suggestions"
        />
        <datalist id="tag-suggestions">
          {allTags.filter((t) => !tags.includes(t)).map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </div>

      <div className="editor-body">
        {preview ? (
          <div
            className="markdown-preview"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
          />
        ) : (
          <textarea
            ref={contentRef}
            className="editor-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onBlur={handleSave}
            placeholder="输入内容... 使用 [[标题]] 创建双向链接"
          />
        )}
      </div>

      {backlinks.length > 0 && (
        <div className="backlinks-section">
          <h4>反向链接 ({backlinks.length})</h4>
          <div className="backlinks-list">
            {backlinks.map((bl) => (
              <span key={bl.id} className="backlink-item">
                📎 {bl.title}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
