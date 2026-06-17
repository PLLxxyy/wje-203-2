import { AppState, Notebook, Category, Card, Link } from './types';

const STORAGE_KEY = 'personal-knowledge-base';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    // ignore
  }
  const defaultNotebook: Notebook = {
    id: generateId(),
    name: '默认笔记本',
    children: [
      { id: generateId(), name: '未分类', children: [] },
    ],
  };
  return {
    notebooks: [defaultNotebook],
    cards: [],
    links: [],
    selectedNotebookId: defaultNotebook.id,
    selectedCategoryId: defaultNotebook.children[0].id,
    selectedCardId: null,
    searchQuery: '',
    selectedTag: null,
    showTodoOnly: false,
  };
}

function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function getInitialState(): AppState {
  return loadState();
}

export function persistState(state: AppState): void {
  saveState(state);
}

export { generateId };

// ---- helper: walk notebooks/categories ----

export function findCategoryPath(
  notebooks: Notebook[],
  categoryId: string
): { notebook: Notebook; category: Category } | null {
  for (const nb of notebooks) {
    if (nb.id === categoryId) {
      return { notebook: nb, category: { id: nb.id, name: nb.name, children: nb.children } };
    }
    const found = findInCategories(nb, nb.children, categoryId);
    if (found) return { notebook: nb, category: found };
  }
  return null;
}

function findInCategories(
  notebook: Notebook,
  categories: Category[],
  categoryId: string
): Category | null {
  for (const cat of categories) {
    if (cat.id === categoryId) return cat;
    const found = findInCategories(notebook, cat.children, categoryId);
    if (found) return found;
  }
  return null;
}

// ---- parse [[links]] ----

export function parseLinks(content: string, cards: Card[]): Link[] {
  const regex = /\[\[([^\]]+)\]\]/g;
  const links: Link[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    const title = match[1].trim();
    const target = cards.find((c) => c.title === title);
    if (target) {
      links.push({ sourceId: '', targetId: target.id }); // sourceId set by caller
    }
  }
  return links;
}

export function buildLinksForCard(cardId: string, content: string, cards: Card[]): Link[] {
  const regex = /\[\[([^\]]+)\]\]/g;
  const links: Link[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    const title = match[1].trim();
    const target = cards.find((c) => c.title === title && c.id !== cardId);
    if (target) {
      links.push({ sourceId: cardId, targetId: target.id });
    }
  }
  return links;
}

export function rebuildAllLinks(cards: Card[]): Link[] {
  const allLinks: Link[] = [];
  for (const card of cards) {
    const cardLinks = buildLinksForCard(card.id, card.content, cards);
    allLinks.push(...cardLinks);
  }
  return allLinks;
}
