import React from 'react';
import { Card } from '../types';

interface Props {
  cards: Card[];
  selectedCardId: string | null;
  onSelect: (id: string) => void;
  onToggleTodo: (id: string) => void;
  onNew: () => void;
}

export default function CardList({ cards, selectedCardId, onSelect, onToggleTodo, onNew }: Props) {
  return (
    <div className="card-list">
      <div className="card-list-header">
        <h3>笔记卡片 ({cards.length})</h3>
        <button className="btn-primary btn-new" onClick={onNew}>+ 新建</button>
      </div>
      <div className="card-list-items">
        {cards.length === 0 && (
          <div className="card-list-empty">暂无卡片，点击"新建"创建</div>
        )}
        {cards.map((card) => (
          <div
            key={card.id}
            className={`card-list-item ${card.id === selectedCardId ? 'selected' : ''} ${card.todo ? 'todo' : ''}`}
            onClick={() => onSelect(card.id)}
          >
            <button
              className={`todo-toggle ${card.todo ? 'active' : ''}`}
              title={card.todo ? '取消待办' : '标记待办'}
              onClick={(e) => {
                e.stopPropagation();
                onToggleTodo(card.id);
              }}
            >
              {card.todo ? '⭐' : '☆'}
            </button>
            <div className="card-item-content">
              <div className="card-item-title">{card.title || '无标题'}</div>
              <div className="card-item-preview">
                {card.content.slice(0, 80)}
                {card.content.length > 80 ? '...' : ''}
              </div>
              <div className="card-item-meta">
                {card.tags.map((tag) => (
                  <span key={tag} className="card-item-tag">{tag}</span>
                ))}
                <span className="card-item-date">
                  {new Date(card.updatedAt).toLocaleDateString('zh-CN')}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
