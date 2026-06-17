import React, { useState } from 'react';
import { Notebook, Category } from '../types';

interface Props {
  notebooks: Notebook[];
  selectedNotebookId: string | null;
  selectedCategoryId: string | null;
  showTodoOnly: boolean;
  todoCount: number;
  onSelectNotebook: (id: string) => void;
  onSelectCategory: (id: string) => void;
  onToggleShowTodoOnly: () => void;
  onAddNotebook: (name: string) => void;
  onAddCategory: (parentId: string, name: string, parentType: 'notebook' | 'category') => void;
  onRenameNotebook: (id: string, name: string) => void;
  onRenameCategory: (id: string, name: string) => void;
  onDeleteNotebook: (id: string) => void;
  onDeleteCategory: (id: string) => void;
}

export default function Sidebar({
  notebooks,
  selectedNotebookId,
  selectedCategoryId,
  showTodoOnly,
  todoCount,
  onSelectNotebook,
  onSelectCategory,
  onToggleShowTodoOnly,
  onAddNotebook,
  onAddCategory,
  onRenameNotebook,
  onRenameCategory,
  onDeleteNotebook,
  onDeleteCategory,
}: Props) {
  const [addingNotebook, setAddingNotebook] = useState(false);
  const [newNotebookName, setNewNotebookName] = useState('');
  const [addingCategory, setAddingCategory] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  function handleAddNotebook() {
    if (newNotebookName.trim()) {
      onAddNotebook(newNotebookName.trim());
      setNewNotebookName('');
      setAddingNotebook(false);
    }
  }

  function handleAddCategory(parentId: string, parentType: 'notebook' | 'category') {
    if (newCategoryName.trim()) {
      onAddCategory(parentId, newCategoryName.trim(), parentType);
      setNewCategoryName('');
      setAddingCategory(null);
    }
  }

  function startRename(id: string, currentName: string) {
    setRenamingId(id);
    setRenameValue(currentName);
  }

  function commitRename(id: string, type: 'notebook' | 'category') {
    if (renameValue.trim()) {
      if (type === 'notebook') {
        onRenameNotebook(id, renameValue.trim());
      } else {
        onRenameCategory(id, renameValue.trim());
      }
    }
    setRenamingId(null);
  }

  function renderCategory(cat: Category, notebookId: string, depth: number) {
    const isSelected = selectedCategoryId === cat.id;
    const isRenaming = renamingId === cat.id;
    const isAddingChild = addingCategory === cat.id;

    return (
      <div key={cat.id}>
        <div
          className={`tree-item ${isSelected ? 'selected' : ''}`}
          style={{ paddingLeft: 12 + depth * 16 }}
          onClick={() => onSelectCategory(cat.id)}
          onContextMenu={(e) => {
            e.preventDefault();
            startRename(cat.id, cat.name);
          }}
          onDoubleClick={() => startRename(cat.id, cat.name)}
        >
          <span className="tree-icon">📁</span>
          {isRenaming ? (
            <input
              className="rename-input"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onBlur={() => commitRename(cat.id, 'category')}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename(cat.id, 'category');
                if (e.key === 'Escape') setRenamingId(null);
              }}
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span className="tree-label">{cat.name}</span>
          )}
          <span className="tree-actions">
            <button
              className="btn-icon"
              title="添加子分类"
              onClick={(e) => {
                e.stopPropagation();
                setAddingCategory(cat.id);
                setNewCategoryName('');
              }}
            >+</button>
            <button
              className="btn-icon btn-delete"
              title="删除"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteCategory(cat.id);
              }}
            >×</button>
          </span>
        </div>
        {isAddingChild && (
          <div className="tree-item adding" style={{ paddingLeft: 12 + (depth + 1) * 16 }}>
            <span className="tree-icon">📂</span>
            <input
              className="rename-input"
              placeholder="分类名称..."
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onBlur={() => handleAddCategory(cat.id, 'category')}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddCategory(cat.id, 'category');
                if (e.key === 'Escape') setAddingCategory(null);
              }}
              autoFocus
            />
          </div>
        )}
        {cat.children.map((child) => renderCategory(child, notebookId, depth + 1))}
      </div>
    );
  }

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2>📚 知识库</h2>
        <button
          className="btn-icon btn-add"
          title="新建笔记本"
          onClick={() => { setAddingNotebook(true); setNewNotebookName(''); }}
        >+</button>
      </div>
      <div className="sidebar-quick">
        <div
          className={`tree-item todo-item ${showTodoOnly ? 'selected' : ''}`}
          onClick={onToggleShowTodoOnly}
        >
          <span className="tree-icon">⭐</span>
          <span className="tree-label">待办</span>
          <span className="todo-count">{todoCount}</span>
        </div>
      </div>
      <div className="sidebar-tree">
        {addingNotebook && (
          <div className="tree-item adding" style={{ paddingLeft: 12 }}>
            <span className="tree-icon">📓</span>
            <input
              className="rename-input"
              placeholder="笔记本名称..."
              value={newNotebookName}
              onChange={(e) => setNewNotebookName(e.target.value)}
              onBlur={handleAddNotebook}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddNotebook();
                if (e.key === 'Escape') setAddingNotebook(false);
              }}
              autoFocus
            />
          </div>
        )}
        {notebooks.map((nb) => {
          const isNbSelected = selectedNotebookId === nb.id;
          const isRenaming = renamingId === nb.id;
          const isAddingCat = addingCategory === nb.id;
          return (
            <div key={nb.id}>
              <div
                className={`tree-item notebook ${isNbSelected ? 'selected' : ''}`}
                style={{ paddingLeft: 12 }}
                onClick={() => onSelectNotebook(nb.id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  startRename(nb.id, nb.name);
                }}
                onDoubleClick={() => startRename(nb.id, nb.name)}
              >
                <span className="tree-icon">📓</span>
                {isRenaming ? (
                  <input
                    className="rename-input"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={() => commitRename(nb.id, 'notebook')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(nb.id, 'notebook');
                      if (e.key === 'Escape') setRenamingId(null);
                    }}
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <span className="tree-label">{nb.name}</span>
                )}
                <span className="tree-actions">
                  <button
                    className="btn-icon"
                    title="添加分类"
                    onClick={(e) => {
                      e.stopPropagation();
                      setAddingCategory(nb.id);
                      setNewCategoryName('');
                    }}
                  >+</button>
                  <button
                    className="btn-icon btn-delete"
                    title="删除笔记本"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteNotebook(nb.id);
                    }}
                  >×</button>
                </span>
              </div>
              {isAddingCat && (
                <div className="tree-item adding" style={{ paddingLeft: 28 }}>
                  <span className="tree-icon">📂</span>
                  <input
                    className="rename-input"
                    placeholder="分类名称..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onBlur={() => handleAddCategory(nb.id, 'notebook')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddCategory(nb.id, 'notebook');
                      if (e.key === 'Escape') setAddingCategory(null);
                    }}
                    autoFocus
                  />
                </div>
              )}
              {nb.children.map((child) => renderCategory(child, nb.id, 1))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
