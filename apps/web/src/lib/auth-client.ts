import { createAuthClient } from "better-auth/react";
import { API_URL } from "./api";

export const authClient = createAuthClient({
  baseURL: API_URL,
  fetchOptions: {
    credentials: "include",
  },
})
export const { signIn, signUp, signOut, useSession } = authClient;
export async function getAuthSession() {
  const { data } = await authClient.getSession()
  return data
}
