import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import Layout from '@/components/layout';
import ClientDashboard from '@/components/client-dashboard';
import SupplierDashboard from '@/components/supplier-dashboard';
import { Loader2 } from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  
  const { data: dashboardData, isLoading, error } = useQuery({
    queryKey: ['/api/dashboard'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-10 w-10 animate-spin text-primary-500" />
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <h2 className="text-xl font-semibold text-gray-700 mb-2">Error loading dashboard</h2>
          <p className="text-gray-500 mb-6">{(error as Error).message}</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {user?.role === 'client' ? (
        <ClientDashboard data={dashboardData} />
      ) : (
        <SupplierDashboard data={dashboardData} />
      )}
    </Layout>
  );
};

export default Dashboard;
