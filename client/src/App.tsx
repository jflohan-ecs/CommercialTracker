import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import AuthPage from "@/pages/auth-page";
import Dashboard from "@/pages/dashboard";
import Submissions from "@/pages/submissions";
import SubmissionDetail from "@/pages/submission-detail";
import UploadAFP from "@/pages/upload-afp";
import Exceptions from "@/pages/exceptions";
import { ProtectedRoute } from "@/lib/protected-route";

function Router() {
  return (
    <Switch>
      <ProtectedRoute path="/" component={Dashboard} />
      <ProtectedRoute path="/submissions" component={Submissions} />
      <ProtectedRoute path="/submissions/:id" component={SubmissionDetail} />
      <ProtectedRoute path="/upload-afp" component={UploadAFP} />
      <ProtectedRoute path="/exceptions" component={Exceptions} />
      <Route path="/auth" component={AuthPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
