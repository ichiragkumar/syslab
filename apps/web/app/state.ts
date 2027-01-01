import { useEffect, useState } from "react";
export async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(
    "/v1" + path,
    body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  const data = await response.json().catch(() => {
    throw Error("Platform API unavailable. Check the local server.");
  });
  if (!response.ok) throw Error(data.error || "Request failed");
  return data;
}
export function useStored<T>(key: string, initial: T) {
  const [state, setState] = useState(initial);
  const [loaded, ready] = useState(false);
  useEffect(() => {
    try {
      const value = localStorage.getItem("systemlab." + key);
      if (value !== null) setState(JSON.parse(value));
    } catch {
      /* Storage optional */
    }
    ready(true);
  }, [key]);
  useEffect(() => {
    if (loaded)
      try {
        localStorage.setItem("systemlab." + key, JSON.stringify(state));
      } catch {
        /* Private browsing */
      }
  }, [key, state, loaded]);
  return [state, setState] as const;
}
