export function authorizeModification(req, res, next) {
  if (!req.user) {
    return res.status(403).json({ error: "Access denied" });
  }

  if (req.user.role === "parent") {
    return next();
  }

  const authenticatedUserId = req.user.userId ?? req.user.id;

  if (
    req.user.role === "child" &&
    String(req.params.userId) === String(authenticatedUserId)
  ) {
    return next();
  }

  return res.status(403).json({ error: "Access denied" });
}