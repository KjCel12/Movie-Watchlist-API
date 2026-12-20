export default function Header({ user, onLogout }) {
  return (
    <header className="panel header-row">
      <div>
        <h1>Family Movie Watchlist</h1>
        <p className="muted">
          Logged in as <strong>{user.username}</strong> (ID: {user.id}, Role:{" "}
          <strong>{user.role}</strong>)
        </p>
      </div>

      <button type="button" onClick={onLogout}>
        Logout
      </button>
    </header>
  );
}