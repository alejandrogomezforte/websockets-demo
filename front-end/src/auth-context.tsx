import { createContext, useContext, useState } from "react";

interface User {
  id: string;
  email: string;
  name: string;
  token: string;
}

const AVAILABLE_USERS: User[] = [
  { id: "alice", email: "alice@example.com", name: "Alice", token: "token-alice" },
  { id: "bob", email: "bob@example.com", name: "Bob", token: "token-bob" },
  { id: "dave", email: "dave@example.com", name: "Dave", token: "token-dave" },
];

interface AuthContextType {
  user: User;
  users: User[];
  switchUser: (id: string) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(AVAILABLE_USERS[0]);

  function switchUser(id: string) {
    const found = AVAILABLE_USERS.find((u) => u.id === id);
    if (found) setUser(found);
  }

  return (
    <AuthContext.Provider value={{ user, users: AVAILABLE_USERS, switchUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
