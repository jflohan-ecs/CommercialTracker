import React from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import StatusBadge from '@/components/ui/status-badge';
import { formatDate } from '@/lib/utils';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  ExternalLink,
  HelpCircle,
  MessageSquare,
  Plus,
  Upload
} from 'lucide-react';

interface SupplierDashboardProps {
  data: any;
}

const SupplierDashboard = ({ data }: SupplierDashboardProps) => {
  const [, navigate] = useLocation();

  if (!data) {
    return <div>Loading dashboard data...</div>;
  }

  const { counts, recentSubmissions, pendingClarifications } = data;

  const statusCards = [
    {
      title: "Pending Review",
      count: counts.pendingReview,
      icon: <Clock className="h-8 w-8 text-primary-500" />,
      borderColor: "border-primary-500"
    },
    {
      title: "Need Clarification",
      count: counts.clarificationNeeded,
      icon: <HelpCircle className="h-8 w-8 text-amber-500" />,
      borderColor: "border-amber-500"
    },
    {
      title: "Disallowed Costs",
      count: counts.disallowedCosts,
      icon: <AlertTriangle className="h-8 w-8 text-red-500" />,
      borderColor: "border-red-500"
    },
    {
      title: "Approved",
      count: counts.approved,
      icon: <CheckCircle className="h-8 w-8 text-green-500" />,
      borderColor: "border-green-500"
    }
  ];

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Supplier Dashboard</h2>
        <Button onClick={() => navigate('/upload-afp')}>
          <Upload className="mr-2 h-4 w-4" />
          Submit New AFP
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statusCards.map((card, index) => (
          <Card key={index} className={`border-l-4 ${card.borderColor}`}>
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-gray-500">{card.title}</p>
                  <p className="text-3xl font-bold text-gray-900 my-1">{card.count}</p>
                </div>
                {card.icon}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Your Submission History</CardTitle>
          <Button variant="outline" size="sm" onClick={() => navigate('/submissions')}>
            View All <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Period</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Submission Date</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reference</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recentSubmissions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500">
                      No submissions yet. Submit your first AFP using the button above.
                    </td>
                  </tr>
                ) : (
                  recentSubmissions.map((submission: any) => (
                    <tr key={submission.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {submission.period}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(submission.submissionDate)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {submission.reference}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={submission.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/submissions/${submission.id}`)}
                        >
                          View Details
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {pendingClarifications && pendingClarifications.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Clarifications Requiring Attention</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {pendingClarifications.map((clarification: any) => (
                <div 
                  key={clarification.id} 
                  className="p-4 border border-amber-200 rounded-lg bg-amber-50 flex items-start space-x-4"
                >
                  <MessageSquare className="h-5 w-5 text-amber-500 mt-1 flex-shrink-0" />
                  <div className="flex-1">
                    <div className="flex justify-between">
                      <h4 className="font-medium">Reference: {clarification.reference}</h4>
                      <span className="text-sm text-gray-500">{formatDate(clarification.createdAt)}</span>
                    </div>
                    <p className="text-sm mt-1 text-gray-600">{clarification.message}</p>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="mt-2"
                      onClick={() => navigate(`/submissions/${clarification.submissionId}`)}
                    >
                      Respond
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default SupplierDashboard;
