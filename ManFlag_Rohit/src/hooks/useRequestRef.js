import { useCallback, useRef } from "react";

const randomId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

/**
 * Returns the same id for the same request, and a new one once anything in it changes.
 * The server uses it so that a double tap or a retry never creates a second order.
 */
export function useRequestRef() {
  const last = useRef({ content: null, id: null });
  return useCallback((request) => {
    const content = JSON.stringify(request);
    if (last.current.content !== content) last.current = { content, id: randomId() };
    return last.current.id;
  }, []);
}
