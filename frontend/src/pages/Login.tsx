import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Activity, LogIn, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Check for registration success message
  useEffect(() => {
    if (searchParams.get('registered') === 'true') {
      setSuccess("Account created. Sign in to continue");
    }
  }, [searchParams]);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      // Redirect based on role
      const roleRoutes: Record<string, string> = {
        patient: "/patient/dashboard",
        doctor: "/doctor/dashboard",
        pharma: "/pharma/dashboard",
        admin: "/admin/dashboard"
      };
      const route = roleRoutes[user.role] || "/dashboard";
      navigate(route, { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsLoading(true);

    // Validation
    if (!email.trim() || !password.trim()) {
      setError("Enter your email and password");
      setIsLoading(false);
      return;
    }

    if (!email.includes("@")) {
      setError("Enter a valid email address");
      setIsLoading(false);
      return;
    }

    try {
      await login(email, password);
      
      // Navigation will happen in useEffect when isAuthenticated changes
      // But we can also navigate here based on user role
      if (user) {
        const roleRoutes: Record<string, string> = {
          patient: "/patient/dashboard",
          doctor: "/doctor/dashboard",
          pharma: "/pharma/dashboard",
          admin: "/admin/dashboard"
        };
        const route = roleRoutes[user.role] || "/dashboard";
        navigate(route);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Email or password is incorrect");
      setPassword(""); // Clear password field
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex h-14 w-full max-w-[1280px] items-center px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2 text-foreground">
          <Activity className="h-4 w-4" strokeWidth={1.75} />
          <span className="text-sm font-medium">Fever Oracle</span>
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="rise w-full max-w-sm">
          <h1 className="text-2xl font-medium text-foreground">Sign in</h1>
          <p className="mt-2 text-sm text-muted-foreground">Doctors, pharma teams and patients use the same sign-in</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
            {error && (
              <Alert variant="destructive" className="border-heat-high/30 bg-heat-high/10 text-heat-high">
                <AlertCircle className="h-4 w-4" strokeWidth={1.5} />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert className="border-success/30 bg-success/10 text-success">
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                <AlertDescription>{success}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@hospital.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                autoComplete="email"
                className="h-11"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                autoComplete="current-password"
                className="h-11"
                required
              />
            </div>

            <Button type="submit" className="h-11 w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                  Signing in
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" strokeWidth={1.5} />
                  Sign in
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 text-sm text-muted-foreground">
            New here?{" "}
            <Link to="/register" className="rounded-sm text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground">
              Create an account
            </Link>
          </p>

          {/* Demo access for reviewers */}
          <div className="mt-10 flex items-center justify-between gap-4 rounded-lg border bg-card px-4 py-3">
            <p className="text-xs text-muted-foreground">
              Demo patient
              <span className="mt-0.5 block font-mono text-faint">dijo-10101 / 12345678</span>
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setEmail("dijo-10101@demo.com");
                setPassword("12345678");
              }}
            >
              Fill in
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;

