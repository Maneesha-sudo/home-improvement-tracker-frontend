import { createContext, useState, useEffect } from "react";
import { loginUser, registerUser } from "../services/authService";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  // ✅ LOGIN
  const login = async (data) => {
    const res = await loginUser(data);

    // Save token
    localStorage.setItem("token", res.data.token);

    // Save user
    setUser(res.data.user);

    return res;
  };

  // ✅ REGISTER (FIXED)
  const register = async (data) => {
    const res = await registerUser(data);

    // Save token (IMPORTANT)
    localStorage.setItem("token", res.data.token);

    // Save user
    setUser(res.data.user);

    return res;
  };

  // ✅ LOGOUT
  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  // ✅ Auto login if token exists
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      setUser({}); // basic session restore
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};