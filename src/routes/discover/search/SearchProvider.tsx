/* Opens and closes the AI Assistant search. The Freshservice top bar's Search box opens it, and so does "/" anywhere outside a field. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import SearchOverlay from './SearchOverlay';

type SearchContextValue = { openSearch: (query?: string) => void; closeSearch: () => void; searchOpen: boolean };
const SearchContext = createContext<SearchContextValue>({ openSearch: () => {}, closeSearch: () => {}, searchOpen: false });

export const useSearch = () => useContext(SearchContext);

const typing = (el: Element | null) => !!el && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || (el as HTMLElement).isContentEditable);

export function SearchProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState<string | null>(null);
  /* Focus goes back to whatever opened the search. */
  const opener = useRef<HTMLElement | null>(null);

  const openSearch = useCallback((q = '') => {
    opener.current = document.activeElement as HTMLElement | null;
    setQuery(q);
  }, []);
  const closeSearch = useCallback(() => {
    setQuery(null);
    window.setTimeout(() => opener.current?.focus?.(), 0);
  }, []);

  /* The left nav stays in view while the search is open; going somewhere from it closes the search. */
  const { pathname } = useLocation();
  useEffect(() => { setQuery(null); }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && query === null && !typing(document.activeElement) && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        openSearch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [query, openSearch]);

  const value = useMemo(() => ({ openSearch, closeSearch, searchOpen: query !== null }), [openSearch, closeSearch, query]);
  return (
    <SearchContext.Provider value={value}>
      {children}
      {query !== null && <SearchOverlay initial={query} onClose={closeSearch} />}
    </SearchContext.Provider>
  );
}
