import { renderHook, waitFor, act } from "@testing-library/react";
import { StoreProvider, useStore, initialStates } from "@/hooks/use-store";
import { storageKeys } from "@/utility/constant";
import { mockAuth } from "@/test/fixtures";
import { authService } from "@/utility/auth-service";
import { clearAuth } from "@/test/auth-helpers";

function wrapper({ children }: { children: React.ReactNode }) {
  return <StoreProvider>{children}</StoreProvider>;
}

describe("StoreProvider / useStore", () => {
  beforeEach(() => clearAuth());

  it("initial state has auth=null, user=null, hydrated=false", () => {
    expect(initialStates.auth).toBeNull();
    expect(initialStates.user).toBeNull();
    expect(initialStates.hydrated).toBe(false);
  });

  it("after mount, reads localStorage memento:auth and sets auth + hydrated=true", async () => {
    localStorage.setItem(storageKeys.auth, JSON.stringify(mockAuth));
    const { result } = renderHook(() => useStore(), { wrapper });

    await waitFor(() => {
      expect(result.current.hydrated).toBe(true);
    });
    expect(result.current.auth).toEqual(mockAuth);
  });

  it("setAuth stores to localStorage and updates state", async () => {
    const { result } = renderHook(() => useStore(), { wrapper });
    await waitFor(() => expect(result.current.hydrated).toBe(true));

    act(() => result.current.setAuth?.(mockAuth));

    expect(localStorage.getItem(storageKeys.auth)).toBe(JSON.stringify(mockAuth));
    expect(result.current.auth).toEqual(mockAuth);
  });

  it("setAuth opens on the session's user so sign-in skips the bare profile loader", async () => {
    const { result } = renderHook(() => useStore(), { wrapper });
    await waitFor(() => expect(result.current.hydrated).toBe(true));

    const sessionUser = { _id: "u1", email: "a@b.com", onboarding_status: "completed" };
    act(() => result.current.setAuth?.({ ...mockAuth, user: sessionUser }));

    expect(result.current.user).toEqual(sessionUser);
  });

  it("setAuth replaces another account's user instead of merging into it", async () => {
    const { result } = renderHook(() => useStore(), { wrapper });
    await waitFor(() => expect(result.current.hydrated).toBe(true));

    act(() => result.current.setUser?.({ _id: "old", nickname: "Old" } as unknown as import("@/utility/interface").IUser));
    act(() => result.current.setAuth?.({ ...mockAuth, user: { _id: "new", email: "n@b.com" } }));

    expect(result.current.user).toEqual({ _id: "new", email: "n@b.com" });
  });

  it("setUser updates user state", async () => {
    const { result } = renderHook(() => useStore(), { wrapper });
    await waitFor(() => expect(result.current.hydrated).toBe(true));

    const user = { _id: "u1", email: "a@b.com", first_name: "A", last_name: "B" } as unknown as import("@/utility/interface").IUser;
    act(() => result.current.setUser?.(user));

    expect(result.current.user).toEqual(user);
  });

  it("setHeaderTitle updates headerTitle", async () => {
    const { result } = renderHook(() => useStore(), { wrapper });
    await waitFor(() => expect(result.current.hydrated).toBe(true));

    act(() => result.current.setHeaderTitle?.("My Title"));

    expect(result.current.headerTitle).toBe("My Title");
  });
  it("stops authenticated providers when the API invalidates the session", async () => {
    localStorage.setItem(storageKeys.auth, JSON.stringify(mockAuth));
    const { result } = renderHook(() => useStore(), { wrapper });
    await waitFor(() => expect(result.current.auth).toEqual(mockAuth));
    act(() => authService.clearAuth());
    expect(result.current.auth).toBeNull();
    expect(result.current.user).toBeNull();
  });

});
