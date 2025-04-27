import React, { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Redirect } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Logo from "@/components/ui/logo";
import { Building2, LockIcon, MailIcon, UserIcon } from "lucide-react";

// Login schema
const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

// Registration schema
const registerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().min(1, "Full name is required"),
  email: z.string().email("Invalid email address"),
  organization: z.string().min(1, "Organization is required"),
  role: z.enum(["supplier", "client"]),
});

type LoginFormValues = z.infer<typeof loginSchema>;
type RegisterFormValues = z.infer<typeof registerSchema>;

const AuthPage = () => {
  const [activeTab, setActiveTab] = useState<string>("login");
  const { user, loginMutation, registerMutation } = useAuth();
  
  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      password: "",
      fullName: "",
      email: "",
      organization: "",
      role: "supplier",
    },
  });

  const onLoginSubmit = (data: LoginFormValues) => {
    console.log("Login form submitted:", data);
    loginMutation.mutate(data, {
      onSuccess: () => {
        console.log("Login mutation completed, manually redirecting to dashboard");
        window.location.href = "/"; // Force a hard redirect to the root route
      }
    });
  };

  const onRegisterSubmit = (data: RegisterFormValues) => {
    console.log("Register form submitted:", data);
    registerMutation.mutate(data, {
      onSuccess: () => {
        console.log("Registration completed, manually redirecting to dashboard");
        window.location.href = "/"; // Force a hard redirect to the root route
      }
    });
  };

  // Redirect if already logged in
  if (user) {
    return <Redirect to="/" />;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gray-50">
      {/* Left side - Auth forms */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <Logo size="lg" />
          </div>

          <Tabs 
            defaultValue="login" 
            value={activeTab} 
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="grid grid-cols-2 w-full mb-8">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="register">Register</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <Card>
                <CardHeader>
                  <CardTitle>Login to your account</CardTitle>
                  <CardDescription>
                    Enter your credentials to access your account
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="username">Username</Label>
                      <div className="relative">
                        <UserIcon className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="username"
                          placeholder="Username"
                          className="pl-10"
                          {...loginForm.register("username")}
                        />
                      </div>
                      {loginForm.formState.errors.username && (
                        <p className="text-red-500 text-xs">
                          {loginForm.formState.errors.username.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password">Password</Label>
                      <div className="relative">
                        <LockIcon className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="password"
                          type="password"
                          placeholder="Password"
                          className="pl-10"
                          {...loginForm.register("password")}
                        />
                      </div>
                      {loginForm.formState.errors.password && (
                        <p className="text-red-500 text-xs">
                          {loginForm.formState.errors.password.message}
                        </p>
                      )}
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full" 
                      disabled={loginMutation.isPending}
                    >
                      {loginMutation.isPending ? "Logging in..." : "Login"}
                    </Button>
                  </form>
                </CardContent>
                <CardFooter className="flex justify-center">
                  <p className="text-sm text-gray-500">
                    Don't have an account?{" "}
                    <button
                      type="button"
                      className="text-primary-500 hover:underline font-medium"
                      onClick={() => setActiveTab("register")}
                    >
                      Register
                    </button>
                  </p>
                </CardFooter>
              </Card>
            </TabsContent>

            <TabsContent value="register">
              <Card>
                <CardHeader>
                  <CardTitle>Create an account</CardTitle>
                  <CardDescription>
                    Enter your details to create a new account
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="fullName">Full Name</Label>
                      <div className="relative">
                        <UserIcon className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="fullName"
                          placeholder="Full Name"
                          className="pl-10"
                          {...registerForm.register("fullName")}
                        />
                      </div>
                      {registerForm.formState.errors.fullName && (
                        <p className="text-red-500 text-xs">
                          {registerForm.formState.errors.fullName.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <div className="relative">
                        <MailIcon className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="email"
                          type="email"
                          placeholder="Email"
                          className="pl-10"
                          {...registerForm.register("email")}
                        />
                      </div>
                      {registerForm.formState.errors.email && (
                        <p className="text-red-500 text-xs">
                          {registerForm.formState.errors.email.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="organization">Organization</Label>
                      <div className="relative">
                        <Building2 className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="organization"
                          placeholder="Organization"
                          className="pl-10"
                          {...registerForm.register("organization")}
                        />
                      </div>
                      {registerForm.formState.errors.organization && (
                        <p className="text-red-500 text-xs">
                          {registerForm.formState.errors.organization.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="username">Username</Label>
                      <div className="relative">
                        <UserIcon className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="username"
                          placeholder="Username"
                          className="pl-10"
                          {...registerForm.register("username")}
                        />
                      </div>
                      {registerForm.formState.errors.username && (
                        <p className="text-red-500 text-xs">
                          {registerForm.formState.errors.username.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password">Password</Label>
                      <div className="relative">
                        <LockIcon className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="password"
                          type="password"
                          placeholder="Password"
                          className="pl-10"
                          {...registerForm.register("password")}
                        />
                      </div>
                      {registerForm.formState.errors.password && (
                        <p className="text-red-500 text-xs">
                          {registerForm.formState.errors.password.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="role">Account Type</Label>
                      <div className="flex space-x-4">
                        <div className="flex items-center">
                          <input
                            type="radio"
                            id="supplier"
                            value="supplier"
                            className="h-4 w-4 text-primary-500 focus:ring-primary-500 border-gray-300"
                            {...registerForm.register("role")}
                            defaultChecked
                          />
                          <label htmlFor="supplier" className="ml-2 text-sm text-gray-700">
                            Supplier
                          </label>
                        </div>
                        <div className="flex items-center">
                          <input
                            type="radio"
                            id="client"
                            value="client"
                            className="h-4 w-4 text-primary-500 focus:ring-primary-500 border-gray-300"
                            {...registerForm.register("role")}
                          />
                          <label htmlFor="client" className="ml-2 text-sm text-gray-700">
                            Client
                          </label>
                        </div>
                      </div>
                      {registerForm.formState.errors.role && (
                        <p className="text-red-500 text-xs">
                          {registerForm.formState.errors.role.message}
                        </p>
                      )}
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full" 
                      disabled={registerMutation.isPending}
                    >
                      {registerMutation.isPending ? "Creating account..." : "Register"}
                    </Button>
                  </form>
                </CardContent>
                <CardFooter className="flex justify-center">
                  <p className="text-sm text-gray-500">
                    Already have an account?{" "}
                    <button
                      type="button"
                      className="text-primary-500 hover:underline font-medium"
                      onClick={() => setActiveTab("login")}
                    >
                      Login
                    </button>
                  </p>
                </CardFooter>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Right side - Hero banner */}
      <div className="hidden md:flex md:w-1/2 bg-primary-500 text-white p-8 flex-col justify-center">
        <div className="max-w-lg mx-auto">
          <div className="flex flex-col items-center mb-8">
            <h1 className="text-4xl font-bold mb-4">NEC4 AfP Analyser</h1>
          </div>
          <h2 className="text-2xl font-semibold mb-4">Intelligent Commercial Management</h2>
          
          <p className="mb-6 text-primary-100">
            Streamlining the NEC4 Applications for Payment process with automated validation and risk management.
          </p>
          
          <div className="grid grid-cols-2 gap-6 mb-8">
            <div className="space-y-2">
              <h3 className="font-semibold text-lg">For Suppliers</h3>
              <ul className="list-disc list-inside space-y-1 text-primary-100">
                <li>Easy document upload</li>
                <li>Real-time validation feedback</li>
                <li>Status tracking</li>
                <li>Streamlined communications</li>
              </ul>
            </div>
            
            <div className="space-y-2">
              <h3 className="font-semibold text-lg">For Clients</h3>
              <ul className="list-disc list-inside space-y-1 text-primary-100">
                <li>Automated document checking</li>
                <li>Disallowed cost flagging</li>
                <li>Exception management</li>
                <li>Complete audit trail</li>
              </ul>
            </div>
          </div>
          
          <div className="text-center mt-8">
            <p className="text-primary-100 italic">
              "Bringing certainty, control and transparency to your NEC4 contract management processes."
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
