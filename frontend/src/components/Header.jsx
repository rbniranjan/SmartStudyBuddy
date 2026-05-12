export default function Header({ currentUser, onLogout }) {
  return (
    <header className="topbar">
      <div>
        <p className="topbar-kicker">Assignment Prototype</p>
        <h2>Smart Study Buddy</h2>
      </div>
      <div className="topbar-actions">
        <div className="topbar-note">
          <span className="status-dot" />
          <span>{currentUser ? `Signed in as ${currentUser.name}` : "Login required"}</span>
        </div>
        {currentUser ? (
          <button className="button button-secondary" onClick={onLogout} type="button">
            Logout
          </button>
        ) : null}
      </div>
    </header>
  );
}
