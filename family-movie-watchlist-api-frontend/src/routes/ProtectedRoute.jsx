import { Navigate } from "react-router-dom";
import { decodeJwtPayload, getToken } from "../api.js";

export default function ProtectedRoute({ children }) {
  const token = getToken();
  const user = token ? decodeJwtPayload(token) : null;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
