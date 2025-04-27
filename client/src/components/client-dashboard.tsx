import React from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import AfpSubmissionTable from '@/components/afp-submission-table';
import DisallowedCostsTable from '@/components/disallowed-costs-table';
import { formatCurrency } from '@/lib/utils';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
  ExternalLink,
  HelpCircle
} from 'lucide-react';

interface ClientDashboardProps {
  data: any;
}

const ClientDashboard = ({ data }: ClientDashboardProps) => {
  const [, navigate] = useLocation();

  if (!data) {
    return <div>Loading dashboard data...</div>;
  }

  const { counts, values, recentSubmissions } = data;

  const statusCards = [
    {
      title: "Pending Review",
      count: counts.pendingReview,
      value: values.pendingReview,
      icon: <Clock className="h-8 w-8 text-primary-500" />,
      borderColor: "border-primary-500"
    },
    {
      title: "Clarification Needed",
      count: counts.clarificationNeeded,
      value: values.clarificationNeeded,
      icon: <HelpCircle className="h-8 w-8 text-amber-500" />,
      borderColor: "border-amber-500"
    },
    {
      title: "Disallowed Costs",
      count: counts.disallowedCosts,
      value: values.disallowedCosts,
      icon: <AlertTriangle className="h-8 w-8 text-red-500" />,
      borderColor: "border-red-500"
    },
    {
      title: "Approved",
      count: counts.approved,
      value: values.approved,
      icon: <CheckCircle className="h-8 w-8 text-green-500" />,
      borderColor: "border-green-500"
    }
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">AFP Submission Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {statusCards.map((card, index) => (
            <Card key={index} className={`border-l-4 ${card.borderColor}`}>
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-gray-500">{card.title}</p>
                    <p className="text-3xl font-bold text-gray-900 my-1">{card.count}</p>
                    <p className="text-sm text-gray-500">Total value: {formatCurrency(card.value)}</p>
                  </div>
                  {card.icon}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Submissions</CardTitle>
          <Button variant="outline" size="sm" onClick={() => navigate('/submissions')}>
            View All <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          <AfpSubmissionTable submissions={recentSubmissions} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Flagged Disallowed Costs</CardTitle>
          <Button variant="outline" size="sm" onClick={() => navigate('/exceptions')}>
            View All <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          <DisallowedCostsTable limit={5} />
        </CardContent>
      </Card>
    </div>
  );
};

export default ClientDashboard;
