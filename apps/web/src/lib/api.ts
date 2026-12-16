import { hc } from "hono/client"
import { type AppType } from "../../../api/src/index"
export const client = hc<AppType>('http://localhost:3000', {
    fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        fetch(input, {
            ...init,
            credentials: 'include',
        }),
})
