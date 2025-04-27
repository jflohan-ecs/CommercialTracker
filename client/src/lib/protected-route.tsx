import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { Redirect, Route, useLocation } from "wouter";
import { useEffect } from "react";

export function ProtectedRoute({
  path,
  component: Component,
}: {
  path: string;
  component: React.ComponentType<any>;
}) {
  const { user, isLoading } = useAuth();
  const [location, setLocation] = useLocation();

  // Debug logs for protected route
  useEffect(() => {
    console.log("Protected route at path:", path);
    console.log("Current authentication state:", { user, isLoading });
    console.log("Current location:", location);
  }, [path, user, isLoading, location]);

  return (
    <Route path={path}>
      {(params) => {
        if (isLoading) {
          return (
            <div className="flex items-center justify-center min-h-screen">
              <Loader2 className="h-8 w-8 animate-spin text-primary-500" />
            </div>
          );
        }
        
        if (!user) {
          console.log("No user found, redirecting to /auth");
          return <Redirect to="/auth" />;
        }
        
        console.log("User authenticated, rendering component", { role: user.role });
        return <Component {...params} />;
      }}
    </Route>
  );
}
