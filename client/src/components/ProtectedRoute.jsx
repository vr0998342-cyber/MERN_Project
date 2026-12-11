import { Navigate, useLocation } from "react-router-dom";
import { Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="flex items-center gap-3 text-zinc-300">
          <Loader2 className="w-6 h-6 animate-spin text-[#22c55e]" />
          <span className="font-medium text-sm">Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === "owner") {
      return <Navigate to="/admin" replace />;
    }
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 bg-zinc-950">
        <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-white">Access Restricted</h2>
          <p className="text-zinc-400 mt-2 text-sm">
            Your account does not have permission to view this portal.
          </p>
        </div>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
