import { useState, useEffect } from "react";
import { Routes, Route, Navigate, Link, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import Login from "./pages/Login";
import Groups from "./pages/Groups";
import Details from "./pages/Details";
import { Brand, Avatar, Notice } from "./components/UI";

function session() {
  try {
    return (
      localStorage.getItem("token") && JSON.parse(localStorage.getItem("user"))
    );
  } catch {
    return null;
  }
}
export default function App() {
  const [user, setUser] = useState(session);
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();
  function logout(reason = "") {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setNotice(reason);
  }
  useEffect(() => {
    const expire = () => logout("Session expired. Please sign in again.");
    window.addEventListener("expired", expire);
    function syncSession(event) {
      if (event.key === "token" || event.key === null) {
        setUser(session());
        setNotice("");
      }
    }
    window.addEventListener("storage", syncSession);
    return () => {
      window.removeEventListener("expired", expire);
      window.removeEventListener("storage", syncSession);
    };
  }, []);
  function login({ token, user }) {
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("token", token);
    setUser(user);
    setNotice("Signed in as " + user.name + ".");
    navigate("/groups", { replace: true });
  }
  useEffect(() => {
    if (user && notice) {
      const timer = setTimeout(() => setNotice(""), 3200);
      return () => clearTimeout(timer);
    }
  }, [user, notice]);
  if (!user)
    return (
      <Routes>
        <Route
          path="/login"
          element={<Login login={login} notice={notice} />}
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  return (
    <>
      <header className="bg-white border-b border-slate-200">
        <div className="shell row py-4">
          <Link to="/groups">
            <Brand />
          </Link>
          <div className="flex items-center gap-3">
            <Avatar name={user.name} />
            <span className="font-medium">
              <span className="sm:hidden">{user.name.split(" ")[0]}</span>
              <span className="hidden sm:inline">{user.name}</span>
            </span>
            <button
              className="secondary"
              aria-label="Log out"
              onClick={() => logout()}
            >
              <LogOut />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>
      <main key={user._id} className="shell space-y-6 py-8 sm:py-12">
        <Notice>{notice}</Notice>
        <Routes>
          <Route path="/groups" element={<Groups user={user} />} />
          <Route path="/groups/:id" element={<Details user={user} />} />
          <Route path="*" element={<Navigate to="/groups" replace />} />
        </Routes>
      </main>
    </>
  );
}
