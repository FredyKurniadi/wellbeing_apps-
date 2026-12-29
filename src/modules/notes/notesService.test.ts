import { describe, expect, it } from 'vitest';
import { CATEGORY_NOT_EMPTY_ERROR } from '@shared/categories/categoryService';
import {
  addNote,
  countNoteWords,
  createEmptyNotesState,
  deleteNote,
  deleteNotesCategory,
  queryNotes,
  togglePinNote,
  updateNote
} from './notesService';

describe('notesService', () => {
  it('menambah, memperbarui lastUpdate, mem-pin, & mencari catatan beserta metadata', () => {
    const t1 = new Date('2026-12-29T08:00:00.000Z');
    const t2 = new Date('2026-12-29T10:30:00.000Z');
    let state = createEmptyNotesState();

    const r1 = addNote(
      state,
      {
        title: 'Catatan Rapat',
        content: 'Bahas jadwal rilis aplikasi',
        categoryId: 'notecat_work',
        tags: ['kerja', 'rilis'],
        source: 'Meeting Pagi'
      },
      t1
    );
    expect(r1.ok).toBe(true);
    expect(r1.item?.createdAt).toBe(t1.toISOString());
    expect(r1.item?.updatedAt).toBe(t1.toISOString());
    expect(countNoteWords(r1.item!.content)).toBe(4);
    state = r1.state;

    const u1 = updateNote(
      state,
      r1.item!.id,
      { content: 'Bahas jadwal rilis aplikasi versi terbaru' },
      t2
    );
    expect(u1.ok).toBe(true);
    state = u1.state;
    expect(state.items[0].createdAt).toBe(t1.toISOString());
    expect(state.items[0].updatedAt).toBe(t2.toISOString());

    state = togglePinNote(state, r1.item!.id, t2);
    expect(state.items[0].pinned).toBe(true);

    const foundByTag = queryNotes(state, { searchQuery: 'rilis' });
    expect(foundByTag).toHaveLength(1);

    const blocked = deleteNotesCategory(state, 'notecat_work');
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toBe(CATEGORY_NOT_EMPTY_ERROR);

    state = deleteNote(state, r1.item!.id);
    expect(deleteNotesCategory(state, 'notecat_work').ok).toBe(true);
  });
});
