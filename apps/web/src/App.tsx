import React, { useState } from "react";
import { signIn, signUp, signOut, useSession } from "./lib/auth-client";

function App() {
  const { data: session, isPending } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    setError(null);
    const { error } = await signUp.email({
          email,
          password,
          name: email.split("@")[0],
    });
    if (error) setError(error.message ?? "Sign up failed")
  }
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null);
    const { error } = await signIn.email({
      email,
      password
    })
    if (error) setError(error.message ?? "Sign in failed")
  }

  const handleLogout = async (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    setError(null);
    const { error } = await signOut()
    if (error) setError(error.message ?? "Sign out failed")
  }

  if (isPending) {
    return <div className="h-screen flex items-center justify-center">
      <div className="animate-spin"></div>
    </div>
  }

  if (session) {
    return <div className="h-screen flex items-center justify-center">
      Alread Logined in {session.user.name}
      <button
        type="button"
        onClick={handleLogout}
        className="border border-neutral-700 px-4 py-2"
      >
        Logout
      </button>
    </div>
  }

  return (
    <div className="h-screen flex items-center justify-center">
      <form onSubmit={handleLogin} className="flex flex-col gap-3 max-w-sm">
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border border-neutral-700 bg-neutral-800 px-3 py-2"
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="border border-neutral-700 bg-neutral-800 px-3 py-2"
            />
            {error && <p className="text-red-400">{error}</p>}
            <div className="flex gap-2">
              <button type="submit" className="border border-neutral-700 px-4 py-2">
                Sign In
              </button>
              <button
                type="button"
                onClick={handleRegister}
                className="border border-neutral-700 px-4 py-2"
              >
                Sign Up
              </button>
            </div>
          </form>
    </div>
  )
}

export default App
