import { createContext, useContext, useEffect, useReducer } from 'react';

const STORAGE_KEY = 'library_reading_list';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const ReadingListContext = createContext(null);

function loadInitialItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK': {
      const book = action.payload;
      if (!book || !book.id) return state;
      if (state.some((item) => item.id === book.id)) {
        return state;
      }
      return [...state, book];
    }
    case 'REMOVE_BOOK': {
      const id = typeof action.payload === 'string' ? action.payload : action.payload?.id;
      return state.filter((item) => item.id !== id);
    }
    case 'CLEAR_LIST':
      return [];
    case 'SET_LIST': {
      const incoming = Array.isArray(action.payload) ? action.payload : [];
      const seen = new Set();
      return incoming.filter((item) => {
        if (!item?.id || seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });
    }
    default:
      return state;
  }
}

export function ReadingListProvider({ children }) {
  const [items, dispatch] = useReducer(readingListReducer, [], loadInitialItems);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (err) {
      console.error('Failed to persist reading list to localStorage:', err);
    }
  }, [items]);

  const addBook = (book) => dispatch({ type: 'ADD_BOOK', payload: book });
  const removeBook = (bookId) => dispatch({ type: 'REMOVE_BOOK', payload: bookId });
  const clearList = () => dispatch({ type: 'CLEAR_LIST' });

  const mergeGuestListOnLogin = async (token) => {
    const guestItems = loadInitialItems();
    if (!token || guestItems.length === 0) return items;

    try {
      const response = await fetch(`${API_URL}/reading-list/merge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bookIds: guestItems.map((book) => book.id),
        }),
      });

      if (response.ok) {
        const merged = await response.json();
        const serverItems = Array.isArray(merged) ? merged : merged.items ?? guestItems;
        dispatch({ type: 'SET_LIST', payload: serverItems });
        return serverItems;
      }
    } catch {
      // Fall back to retaining deduplicated guest items locally if endpoint is unavailable
    }

    dispatch({ type: 'SET_LIST', payload: guestItems });
    return guestItems;
  };

  return (
    <ReadingListContext.Provider
      value={{
        items,
        count: items.length,
        dispatch,
        addBook,
        removeBook,
        clearList,
        mergeGuestListOnLogin,
      }}
    >
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  const context = useContext(ReadingListContext);
  if (!context) {
    throw new Error('useReadingList must be used within a ReadingListProvider');
  }
  return context;
}
