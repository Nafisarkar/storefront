import { createAuthClient } from "better-auth/react";


export const authClient = createAuthClient({
  baseURL: "http://localhost:3000",
  fetchOptions: {
    credentials: "include",
  },
})
export const { signIn, signUp, signOut, useSession } = authClient;
export async function getAuthSession() {
  const { data } = await authClient.getSession()
  return data
}
