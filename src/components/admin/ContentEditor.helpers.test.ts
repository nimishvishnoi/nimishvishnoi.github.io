import { describe, expect, it, vi } from 'vitest';

vi.mock('firebase/auth', () => ({ getAuth: vi.fn() }));
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  setDoc: vi.fn(),
  deleteDoc: vi.fn(),
  addDoc: vi.fn(),
  serverTimestamp: vi.fn(),
}));
vi.mock('../../services/firebase.firestore', () => ({ getDb: vi.fn(), getFirebaseApp: vi.fn() }));
vi.mock('../../services/auditLog', () => ({ logContentChange: vi.fn() }));

import { fieldToString, stringToField } from './ContentEditor';

describe('ContentEditor array parsing helpers', () => {
  it('parses comma-separated technologies cleanly', () => {
    expect(stringToField('C#, React, AWS', 'array', 'comma')).toEqual(['C#', 'React', 'AWS']);
    expect(fieldToString(['C#', 'React', 'AWS'], 'comma')).toBe('C#, React, AWS');
  });

  it('keeps newline-separated paragraphs intact', () => {
    expect(stringToField('First line\nSecond line', 'array', 'newline')).toEqual([
      'First line',
      'Second line',
    ]);
    expect(fieldToString(['First line', 'Second line'], 'newline')).toBe('First line\nSecond line');
  });

  it('parses numeric values and defaults empty string to 0', () => {
    expect(stringToField('2026', 'number')).toBe(2026);
    expect(stringToField('', 'number')).toBe(0);
  });
});
