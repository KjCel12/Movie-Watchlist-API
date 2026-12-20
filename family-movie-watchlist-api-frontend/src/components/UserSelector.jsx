export default function UserSelector({
  user,
  selectedUserId,
  onUserIdChange,
  onRefresh,
  loading,
}) {
  return (
    <section className="panel controls-row">
      <label className="inline-label">
        User ID:
        <input
          type="number"
          min="1"
          value={selectedUserId}
          onChange={onUserIdChange}
          disabled={user.role !== "parent"}
        />
      </label>

      <button type="button" onClick={onRefresh} disabled={loading}>
        Refresh
      </button>
    </section>
  );
}