import { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import { AuthContext } from "./contexts";

const TOKEN_KEY = "placetrack_token";
const ROLE_KEY = "placetrack_role";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [role, setRole] = useState(() => localStorage.getItem(ROLE_KEY));
  const [user, setUser] = useState(null);
  const [studentRecord, setStudentRecord] = useState(null);
  const [initializing, setInitializing] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const clearAuth = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    setToken(null);
    setRole(null);
    setUser(null);
    setStudentRecord(null);
  }, []);

  const loadSessionProfile = useCallback(async (activeToken, activeRole) => {
    if (!activeToken || !activeRole) {
      setInitializing(false);
      return;
    }

    try {
      if (activeRole === "student") {
        const [profileRes, studentsRes] = await Promise.allSettled([
          API.get("/student/profile"),
          API.get("/studentsdata"),
        ]);

        if (profileRes.status === "fulfilled") {
          const profile = profileRes.value.data;
          setUser(profile);

          if (studentsRes.status === "fulfilled" && Array.isArray(studentsRes.value.data)) {
            const match = studentsRes.value.data.find(
              (s) => Number(s.user_id) === Number(profile.user_id)
            );
            setStudentRecord(match || null);
          }
        } else {
          throw profileRes.reason;
        }
      } else if (activeRole === "admin") {
        const res = await API.get("/admin/dashboard");
        setUser(res.data);
        setStudentRecord(null);
      }
    } catch {
      clearAuth();
    } finally {
      setInitializing(false);
    }
  }, [clearAuth]);

  useEffect(() => {
    if (!token || !role) return;
    let active = true;

    async function hydrate() {
      await loadSessionProfile(token, role);
      if (!active) return;
    }
    hydrate();

    return () => {
      active = false;
    };
  }, [token, role, loadSessionProfile]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuth();
    };
    window.addEventListener("placetrack:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("placetrack:unauthorized", handleUnauthorized);
  }, [clearAuth]);

  const login = async (email, password) => {
    const response = await API.post("/login", { email, password });
    const { access_token, role: userRole } = response.data;

    localStorage.setItem(TOKEN_KEY, access_token);
    localStorage.setItem(ROLE_KEY, userRole);
    setToken(access_token);
    setRole(userRole);
    await loadSessionProfile(access_token, userRole);

    return response.data;
  };

  const register = async (payload) => {
    const response = await API.post("/register", payload);
    return response.data;
  };

  const refreshProfile = async () => {
    if (token && role) {
      await loadSessionProfile(token, role);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        role,
        user,
        studentRecord,
        initializing,
        isAuthenticated: Boolean(token && role),
        login,
        register,
        logout: clearAuth,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
