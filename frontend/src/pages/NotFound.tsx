import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    if (import.meta.env.DEV) {
      console.error("404 Error: User attempted to access non-existent route:", location.pathname);
    }
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <Card className="rise w-full max-w-md p-8 text-center">
        <div className="space-y-4">
          <p className="font-mono text-sm text-faint">404</p>
          <h1 className="text-2xl font-medium">Page not found</h1>
          <p className="text-sm text-muted-foreground">
            The page you're looking for doesn't exist or has been moved.
          </p>
          <div className="pt-2">
            <Link to="/">
              <Button>Return to home</Button>
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default NotFound;
