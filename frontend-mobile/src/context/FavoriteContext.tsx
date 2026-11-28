// context/FavoriteContext.tsx
import React, { createContext, useContext, useCallback, useState } from 'react';
import { favoriteService } from '../services/favoriteService';

interface FavoriteContextValue {
  ids: number[];
  loading: boolean;
  refresh: () => Promise<void>;
  toggle: (concertId: number) => Promise<void>;
  isFavorite: (concertId: number) => boolean;
}

const FavoriteContext = createContext<FavoriteContextValue | undefined>(undefined);

export function FavoriteProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await favoriteService.getFavorites();
      setIds((data as any[]).map((f) => f.concert_id ?? f.id).filter(Boolean));
    } catch {} finally { setLoading(false); }
  }, []);

  const toggle = useCallback(async (concertId: number) => {
    const isFav = ids.includes(concertId);
    try {
      if (isFav) { await favoriteService.removeFavorite(concertId); setIds((p) => p.filter((x) => x !== concertId)); }
      else { await favoriteService.addFavorite(concertId); setIds((p) => [...p, concertId]); }
    } catch {}
  }, [ids]);

  const isFavorite = useCallback((concertId: number) => ids.includes(concertId), [ids]);

  return (
    <FavoriteContext.Provider value={{ ids, loading, refresh, toggle, isFavorite }}>
      {children}
    </FavoriteContext.Provider>
  );
}

export function useFavorites() {
  const ctx = useContext(FavoriteContext);
  if (!ctx) throw new Error('useFavorites harus di dalam FavoriteProvider');
  return ctx;
}