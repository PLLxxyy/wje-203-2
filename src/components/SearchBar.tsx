import React, { useState, useMemo } from 'react';
import { Card } from '../types';

interface Props {
  cards: Card[];
  searchQuery: string;
  selectedTag: string | null;
  onSearch: (query: string) => void;
  onSelectTag: (tag: string | null) => void;
  onSelectCard: (id: string) => void;
}

export default function SearchBar({
  cards,
  searchQuery,
  selectedTag,
  onSearch,
  onSelectTag,
  onSelectCard,
}: Props) {
  const [showResults, setShowResults] = useState(false);

  const allTags = useMemo(
    () => Array.from(new Set(cards.flatMap((c) => c.tags))).sort(),
    [cards]
  );

  const results = useMemo(() => {
    if (!searchQuery.trim() && !selectedTag) return [];
    let filtered = cards;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.content.toLowerCase().includes(q) ||
          c.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    if (selectedTag) {
      filtered = filtered.filter((c) => c.tags.includes(selectedTag));
    }
    return filtered;
  }, [cards, searchQuery, selectedTag]);

  return (
    <div className="search-bar">
      <div className="search-input-wrapper">
        <span className="search-icon">🔍</span>
        <input
          className="search-input"
          placeholder="全文搜索卡片..."
          value={searchQuery}
          onChange={(e) => {
            onSearch(e.target.value);
            setShowResults(true);
          }}
          onFocus={() => setShowResults(true)}
          onBlur={() => setTimeout(() => setShowResults(false), 200)}
        />
        {(searchQuery || selectedTag) && (
          <button
            className="btn-icon search-clear"
            onClick={() => {
              onSearch('');
              onSelectTag(null);
            }}
          >×</button>
        )}
      </div>

      <div className="tag-filter">
        <button
          className={`tag-btn ${selectedTag === null ? 'active' : ''}`}
          onClick={() => onSelectTag(null)}
        >
          全部
        </button>
        {allTags.map((tag) => (
          <button
            key={tag}
            className={`tag-btn ${selectedTag === tag ? 'active' : ''}`}
            onClick={() => onSelectTag(selectedTag === tag ? null : tag)}
          >
            {tag}
          </button>
        ))}
      </div>

      {showResults && results.length > 0 && (
        <div className="search-results">
          {results.map((card) => (
            <div
              key={card.id}
              className="search-result-item"
              onClick={() => {
                onSelectCard(card.id);
                setShowResults(false);
              }}
            >
              <span className="result-title">{card.title}</span>
              <span className="result-snippet">
                {card.content.slice(0, 60)}
                {card.content.length > 60 ? '...' : ''}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
