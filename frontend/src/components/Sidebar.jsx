import { NavLink } from "react-router-dom";

const navItems = [
  { label: "Dashboard", path: "/dashboard", tag: "OV" },
  { label: "My Materials", path: "/materials", tag: "MT" },
  { label: "Ask & Explain", path: "/ask", tag: "AI" },
  { label: "Generate Quiz", path: "/quiz", tag: "QZ" },
  { label: "My Quiz History", path: "/history", tag: "HS" },
  { label: "Study Plan", path: "/study-plan", tag: "PL" },
  { label: "My Progress", path: "/progress", tag: "PR" },
];

export default function Sidebar({ currentUser, onLogout }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-mark">SB</div>
        <div>
          <p className="sidebar-eyebrow">Smart Study Buddy</p>
          <h1>Learning Dashboard</h1>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Primary">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `nav-link${isActive ? " is-active" : ""}`}
          >
            <span className="nav-tag">{item.tag}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-panel card">
        <p className="panel-label">Session</p>
        <h2>{currentUser ? currentUser.name : "Not Signed In"}</h2>
        <p>{currentUser ? currentUser.email : "Login is required to access the dashboard pages."}</p>
        {currentUser ? (
          <button className="button button-secondary" onClick={onLogout} type="button">
            Logout
          </button>
        ) : null}
      </div>
    </aside>
  );
}
