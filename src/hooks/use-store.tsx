"use client";

import { clearCache } from "@/utility";
import type { IAuth, IUser } from "@/utility/interface";
import { AUTH_CLEARED_EVENT, authService } from "@/utility/auth-service";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { PropsWithChildren } from "react";

interface IState {
  headerTitle: string | null;
  auth: IAuth | null;
  user: IUser | null;
  hydrated: boolean;
}

// eslint-disable-next-line react-refresh/only-export-components
export const initialStates: IState = {
  headerTitle: null,
  auth: null,
  user: null,
  hydrated: false,
};

interface StoreContext extends IState {
  setAuth?: (value: IAuth) => void;
  setUser?: (value: IUser) => void;
  setHeaderTitle?: (value: string) => void;
  unsetAuth?: () => Promise<void>;
}

const store = createContext<StoreContext>(initialStates);

/** Supply a scoped view of the store without mutating its owning provider. */
export function StoreValueProvider({ children, value }: PropsWithChildren<{ value: StoreContext }>) {
  return <store.Provider value={value}>{children}</store.Provider>;
}

/**
 * The session carries the signed-in user, so the app can open on it straight away
 * instead of a bare "Loading your profile…" page; AuthCheck's profile fetch then
 * merges in the fresh copy. A different account's user is replaced, never merged.
 */
function seedUser(current: IUser | null, auth: IAuth): IUser | null {
  const sessionUser = auth.user as unknown as IUser | undefined;
  if (!sessionUser) return current;
  const idOf = (user: IUser) => (user as { _id?: string; id?: string })._id ?? (user as { id?: string }).id;
  if (current && idOf(current) === idOf(sessionUser)) return current;
  return sessionUser;
}

export function StoreProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState(initialStates);

  const setAuth = useCallback((auth: IAuth) => {
    authService.setAuthData(auth);
    setState((p) => ({ ...p, auth, user: seedUser(p.user, auth) }));
  }, []);

  const unsetAuth = useCallback(async () => {
    await authService.logout();
    setState((p) => ({ ...p, auth: null, user: null }));
    clearCache();
  }, []);

  const setUser = useCallback((user: IUser) => {
    setState((p) => ({
      ...p,
      user: p.user ? { ...p.user, ...user } : user,
    }));
  }, []);

  const setHeaderTitle = useCallback((title: string) => {
    setState((p) => ({ ...p, headerTitle: title }));
  }, []);

  useEffect(() => {
    const onAuthCleared = () => setState((p) => ({ ...p, auth: null, user: null }));
    window.addEventListener(AUTH_CLEARED_EVENT, onAuthCleared);
    const auth = authService.getAuthData();
    if (auth) {
      setState((p) => ({ ...p, auth, user: seedUser(p.user, auth), hydrated: true }));
    } else {
      setState((p) => ({ ...p, hydrated: true }));
    }
    return () => window.removeEventListener(AUTH_CLEARED_EVENT, onAuthCleared);
  }, []);
  return (
    <store.Provider
      value={{ ...state, unsetAuth, setAuth, setUser, setHeaderTitle }}
    >
      {children}
    </store.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useStore = () => useContext(store);
