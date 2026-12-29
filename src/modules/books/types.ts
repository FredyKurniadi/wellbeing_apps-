import type { Category } from '@shared/categories/categoryService';

export interface BookPage {
  pageNumber: number;
  header?: string;
  title?: string;
  content: string;
  footer?: string;
}

export interface BookItem {
  id: string;
  title: string;
  categoryId: string;
  author?: string;
  tags?: string[];
  pages: BookPage[];
  pageCount?: number;
  isBuiltIn?: boolean;
  isLocked?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BooksState {
  categories: Category[];
  items: BookItem[];
}
