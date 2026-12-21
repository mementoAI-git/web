/** The chat pages that show whose Memento you're talking to, and let you switch. */
export function isChatWorkspace(pathname: string) {
  return (
    pathname.startsWith("/chat") &&
    !/^\/chat\/[^/]+\/voice\/?$/.test(pathname) &&
    !pathname.startsWith("/chat/reply/") &&
    !pathname.startsWith("/chat/reflection/")
  );
}
