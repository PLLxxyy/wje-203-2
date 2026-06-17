export interface Notebook {
  id: string;
  name: string;
  children: Category[];
}

export interface Category {
  id: string;
  name: string;
  children: Category[];
}

export interface Card {
  id: string;
  title: string;
  content: string;
  tags: string[];
  categoryId: string;
  notebookId: string;
  createdAt: number;
  updatedAt: number;
  todo: boolean;
}

export interface Link {
  sourceId: string;
  targetId: string;
}

export interface AppState {
  notebooks: Notebook[];
  cards: Card[];
  links: Link[];
  selectedNotebookId: string | null;
  selectedCategoryId: string | null;
  selectedCardId: string | null;
  searchQuery: string;
  selectedTag: string | null;
  showTodoOnly: boolean;
}
