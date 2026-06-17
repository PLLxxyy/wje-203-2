import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { AppState, Card, Notebook, Category } from './types';
import { getInitialState, persistState, generateId, rebuildAllLinks } from './store';
import Sidebar from './components/Sidebar';
import CardList from './components/CardList';
import CardEditor from './components/CardEditor';
import KnowledgeGraph from './components/KnowledgeGraph';
import SearchBar from './components/SearchBar';

export default function App() {
  const [state, setState] = useState<AppState>(getInitialState);
  const [graphExpanded, setGraphExpanded] = useState(false);
  const [creatingCard, setCreatingCard] = useState(false);

  useEffect(() => {
    persistState(state);
  }, [state]);

  // Filtered cards based on search/tag/todo
  const filteredCards = useMemo(() => {
    let result = state.cards;

    // When showing all todos, skip category/notebook filtering (global view)
    if (!state.showTodoOnly) {
      // Filter by selected category (show cards in this category, or all if none selected)
      if (state.selectedCategoryId) {
        result = result.filter((c) => c.categoryId === state.selectedCategoryId);
      } else if (state.selectedNotebookId) {
        // Collect all category IDs under this notebook
        const notebook = state.notebooks.find((n) => n.id === state.selectedNotebookId);
        if (notebook) {
          const catIds = new Set<string>();
          const collect = (cats: Category[]) => {
            for (const c of cats) {
              catIds.add(c.id);
              collect(c.children);
            }
          };
          catIds.add(notebook.id); // notebook itself
          collect(notebook.children);
          result = result.filter((c) => catIds.has(c.categoryId));
        }
      }
    }

    // Search
    if (state.searchQuery.trim()) {
      const q = state.searchQuery.trim().toLowerCase();
      result = result.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.content.toLowerCase().includes(q) ||
          c.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    // Tag filter
    if (state.selectedTag) {
      result = result.filter((c) => c.tags.includes(state.selectedTag!));
    }

    // Todo filter
    if (state.showTodoOnly) {
      result = result.filter((c) => c.todo);
    }

    // Sort: todo cards first, then by updatedAt descending
    result = [...result].sort((a, b) => {
      if (a.todo && !b.todo) return -1;
      if (!a.todo && b.todo) return 1;
      return b.updatedAt - a.updatedAt;
    });

    return result;
  }, [state.cards, state.selectedCategoryId, state.selectedNotebookId, state.searchQuery, state.selectedTag, state.showTodoOnly]);

  const selectedCard = state.cards.find((c) => c.id === state.selectedCardId) || null;

  // ---- Handlers ----

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      // Rebuild links whenever cards change
      next.links = rebuildAllLinks(next.cards);
      return next;
    });
  }, []);

  function handleSelectNotebook(id: string) {
    setState((prev) => ({
      ...prev,
      selectedNotebookId: id,
      selectedCategoryId: null,
      selectedCardId: null,
      showTodoOnly: false,
    }));
  }

  function handleSelectCategory(id: string) {
    setState((prev) => ({
      ...prev,
      selectedCategoryId: id,
      selectedCardId: null,
      showTodoOnly: false,
    }));
  }

  function handleAddNotebook(name: string) {
    updateState((prev) => ({
      ...prev,
      notebooks: [
        ...prev.notebooks,
        { id: generateId(), name, children: [{ id: generateId(), name: '未分类', children: [] }] },
      ],
    }));
  }

  function handleAddCategory(parentId: string, name: string, parentType: 'notebook' | 'category') {
    updateState((prev) => {
      const notebooks = prev.notebooks.map((nb) => {
        if (parentType === 'notebook' && nb.id === parentId) {
          return { ...nb, children: [...nb.children, { id: generateId(), name, children: [] }] };
        }
        return {
          ...nb,
          children: addCategoryRecursive(nb.children, parentId, name, parentType === 'category'),
        };
      });
      return { ...prev, notebooks };
    });
  }

  function addCategoryRecursive(
    cats: Category[],
    parentId: string,
    name: string,
    isCategory: boolean
  ): Category[] {
    return cats.map((cat) => {
      if (isCategory && cat.id === parentId) {
        return { ...cat, children: [...cat.children, { id: generateId(), name, children: [] }] };
      }
      return { ...cat, children: addCategoryRecursive(cat.children, parentId, name, isCategory) };
    });
  }

  function handleRenameNotebook(id: string, name: string) {
    updateState((prev) => ({
      ...prev,
      notebooks: prev.notebooks.map((nb) => (nb.id === id ? { ...nb, name } : nb)),
    }));
  }

  function handleRenameCategory(id: string, name: string) {
    updateState((prev) => ({
      ...prev,
      notebooks: prev.notebooks.map((nb) => ({
        ...nb,
        children: renameCategoryRecursive(nb.children, id, name),
      })),
    }));
  }

  function renameCategoryRecursive(cats: Category[], id: string, name: string): Category[] {
    return cats.map((cat) => {
      if (cat.id === id) return { ...cat, name };
      return { ...cat, children: renameCategoryRecursive(cat.children, id, name) };
    });
  }

  function handleDeleteNotebook(id: string) {
    if (!confirm('确定删除此笔记本及其所有内容？')) return;
    updateState((prev) => {
      const notebooks = prev.notebooks.filter((nb) => nb.id !== id);
      const nb = prev.notebooks.find((n) => n.id === id);
      const catIds = new Set<string>();
      if (nb) {
        const collect = (cats: Category[]) => {
          for (const c of cats) {
            catIds.add(c.id);
            collect(c.children);
          }
        };
        catIds.add(nb.id);
        collect(nb.children);
      }
      return {
        ...prev,
        notebooks,
        cards: prev.cards.filter((c) => !catIds.has(c.categoryId)),
        selectedNotebookId: prev.selectedNotebookId === id ? null : prev.selectedNotebookId,
        selectedCategoryId: prev.selectedCategoryId && catIds.has(prev.selectedCategoryId) ? null : prev.selectedCategoryId,
        selectedCardId: null,
      };
    });
  }

  function handleDeleteCategory(id: string) {
    if (!confirm('确定删除此分类及其所有子分类和卡片？')) return;
    updateState((prev) => {
      const catIds = new Set<string>([id]);
      const collectIds = (cats: Category[]) => {
        for (const c of cats) {
          catIds.add(c.id);
          collectIds(c.children);
        }
      };
      const findAndCollect = (cats: Category[]): Category[] =>
        cats
          .filter((c) => {
            if (c.id === id) {
              collectIds(c.children);
              return false;
            }
            return true;
          })
          .map((c) => ({ ...c, children: findAndCollect(c.children) }));

      const notebooks = prev.notebooks.map((nb) => ({
        ...nb,
        children: findAndCollect(nb.children),
      }));

      return {
        ...prev,
        notebooks,
        cards: prev.cards.filter((c) => !catIds.has(c.categoryId)),
        selectedCategoryId: prev.selectedCategoryId && catIds.has(prev.selectedCategoryId) ? null : prev.selectedCategoryId,
        selectedCardId: null,
      };
    });
  }

  function handleSelectCard(id: string) {
    setState((prev) => ({ ...prev, selectedCardId: id }));
    setCreatingCard(false);
  }

  function handleSaveCard(updates: Partial<Card>) {
    if (!state.selectedCardId) return;
    updateState((prev) => ({
      ...prev,
      cards: prev.cards.map((c) =>
        c.id === prev.selectedCardId
          ? { ...c, ...updates, updatedAt: Date.now() }
          : c
      ),
    }));
  }

  function handleDeleteCard() {
    if (!state.selectedCardId || !confirm('确定删除此卡片？')) return;
    updateState((prev) => ({
      ...prev,
      cards: prev.cards.filter((c) => c.id !== prev.selectedCardId),
      selectedCardId: null,
    }));
  }

  function handleCreateCard(title: string) {
    const categoryId = state.selectedCategoryId || (state.notebooks[0]?.children[0]?.id || '');
    const notebookId = state.selectedNotebookId || state.notebooks[0]?.id || '';
    const newCard: Card = {
      id: generateId(),
      title,
      content: '',
      tags: [],
      categoryId,
      notebookId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      todo: false,
    };
    updateState((prev) => ({
      ...prev,
      cards: [...prev.cards, newCard],
      selectedCardId: newCard.id,
    }));
    setCreatingCard(false);
  }

  function handleToggleTodo(cardId: string) {
    updateState((prev) => ({
      ...prev,
      cards: prev.cards.map((c) =>
        c.id === cardId
          ? { ...c, todo: !c.todo, updatedAt: Date.now() }
          : c
      ),
    }));
  }

  function handleToggleShowTodoOnly() {
    setState((prev) => ({
      ...prev,
      showTodoOnly: !prev.showTodoOnly,
      selectedCategoryId: null,
      selectedNotebookId: prev.showTodoOnly ? (prev.notebooks[0]?.id ?? null) : null,
    }));
  }

  function handleSearch(query: string) {
    setState((prev) => ({ ...prev, searchQuery: query }));
  }

  function handleSelectTag(tag: string | null) {
    setState((prev) => ({ ...prev, selectedTag: tag }));
  }

  const todoCount = state.cards.filter((c) => c.todo).length;

  return (
    <div className="app">
      <Sidebar
        notebooks={state.notebooks}
        selectedNotebookId={state.selectedNotebookId}
        selectedCategoryId={state.selectedCategoryId}
        showTodoOnly={state.showTodoOnly}
        todoCount={todoCount}
        onSelectNotebook={handleSelectNotebook}
        onSelectCategory={handleSelectCategory}
        onToggleShowTodoOnly={handleToggleShowTodoOnly}
        onAddNotebook={handleAddNotebook}
        onAddCategory={handleAddCategory}
        onRenameNotebook={handleRenameNotebook}
        onRenameCategory={handleRenameCategory}
        onDeleteNotebook={handleDeleteNotebook}
        onDeleteCategory={handleDeleteCategory}
      />

      <div className="main-area">
        <SearchBar
          cards={state.cards}
          searchQuery={state.searchQuery}
          selectedTag={state.selectedTag}
          onSearch={handleSearch}
          onSelectTag={handleSelectTag}
          onSelectCard={handleSelectCard}
        />

        <div className="content-area">
          <CardList
            cards={filteredCards}
            selectedCardId={state.selectedCardId}
            onSelect={handleSelectCard}
            onToggleTodo={handleToggleTodo}
            onNew={() => setCreatingCard(true)}
          />

          <div className="editor-area">
            <CardEditor
              card={selectedCard}
              allCards={state.cards}
              onSave={handleSaveCard}
              onDelete={handleDeleteCard}
              onCreate={handleCreateCard}
              isNewCardMode={creatingCard}
              onCancelNew={() => setCreatingCard(false)}
            />
          </div>
        </div>
      </div>

      <KnowledgeGraph
        cards={state.cards}
        links={state.links}
        selectedCardId={state.selectedCardId}
        onSelectCard={handleSelectCard}
        expanded={graphExpanded}
        onToggleExpand={() => setGraphExpanded(!graphExpanded)}
      />
    </div>
  );
}
