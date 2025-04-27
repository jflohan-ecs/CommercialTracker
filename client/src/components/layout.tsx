import React, { ReactNode, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import Logo from '@/components/ui/logo';
import { Button } from '@/components/ui/button';
import {
  Building2,
  ChevronDown,
  FileText,
  Home,
  AlertTriangle,
  LogOut,
  Settings,
  UploadCloud,
  User
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface LayoutProps {
  children: ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const { user, logoutMutation } = useAuth();
  const [location] = useLocation();
  const [activeTab, setActiveTab] = useState(location);

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const navItems = [
    { title: 'Dashboard', href: '/', icon: <Home className="h-5 w-5" /> },
    { title: 'Submissions', href: '/submissions', icon: <FileText className="h-5 w-5" /> },
  ];

  if (user?.role === 'supplier') {
    navItems.push({ 
      title: 'Submit AFP', 
      href: '/upload-afp', 
      icon: <UploadCloud className="h-5 w-5" /> 
    });
  }

  if (user?.role === 'client') {
    navItems.push({ 
      title: 'Exceptions', 
      href: '/exceptions', 
      icon: <AlertTriangle className="h-5 w-5" /> 
    });
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-primary-500 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Logo className="text-white" />
          
          <div className="flex items-center space-x-4">
            <div className="text-right text-white">
              <p className="text-sm font-medium">{user?.fullName}</p>
              <p className="text-xs text-primary-100 capitalize">{user?.role}</p>
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  className="rounded-full bg-white/10 p-1 text-white hover:bg-white/20"
                >
                  <User className="h-6 w-6" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  <User className="mr-2 h-4 w-4" />
                  <span>Profile</span>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Settings</span>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Building2 className="mr-2 h-4 w-4" />
                  <span>{user?.organization}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative overflow-y-auto focus:outline-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Navigation Tabs */}
          <div className="border-b border-gray-200 mb-6">
            <nav className="-mb-px flex space-x-8">
              {navItems.map((item) => (
                <Link 
                  key={item.href} 
                  href={item.href}
                  onClick={() => setActiveTab(item.href)}
                >
                  <a
                    className={cn(
                      "whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center",
                      activeTab === item.href
                        ? "border-primary-500 text-primary-600"
                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                    )}
                  >
                    <span className="mr-2">{item.icon}</span>
                    {item.title}
                  </a>
                </Link>
              ))}
            </nav>
          </div>
          
          {/* Page Content */}
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500">
              &copy; {new Date().getFullYear()} Integrated Project Delivery Ltd. All rights reserved.
            </div>
            <div className="flex space-x-4 text-sm text-gray-500">
              <a href="#" className="hover:text-gray-700">Terms</a>
              <a href="#" className="hover:text-gray-700">Privacy</a>
              <a href="#" className="hover:text-gray-700">Support</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
