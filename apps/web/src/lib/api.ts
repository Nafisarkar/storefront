import { hc } from "hono/client"
import type { AppType } from "../../../api/src/index"

export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000"

export const client = hc<AppType>(API_URL, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) =>
    fetch(input, {
      ...init,
      credentials: "include",
    }),
})

export async function readErrorMessage(res: Response, fallback: string) {
  try {
    const data: unknown = await res.json()
    if (data && typeof data === "object" && "error" in data && typeof data.error === "string") {
      return data.error
    }
  } catch {
    // Ignore malformed/non-JSON error bodies.
  }
  return fallback
}
