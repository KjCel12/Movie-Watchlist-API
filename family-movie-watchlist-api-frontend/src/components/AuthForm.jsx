export default function AuthForm({
  mode,
  name,
  setName,
  username,
  setUsername,
  password,
  setPassword,
  role,
  setRole,
  loading,
  onSubmit,
}) {
  return (
    <form onSubmit={onSubmit} className="form-stack">
      {mode === "register" && (
        <label>
          Name
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            required
          />
        </label>
      )}

      <label>
        Username
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Username"
          required
        />
      </label>

      <label>
        Password
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 6 characters"
          required
        />
      </label>

      {mode === "register" && (
        <label>
          Role
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="child">child</option>
            <option value="parent">parent</option>
          </select>
        </label>
      )}

      <button type="submit" className="btn-primary" disabled={loading}>
        {loading
          ? "Submitting..."
          : mode === "login"
            ? "Login"
            : "Register"}
      </button>
    </form>
  );
}