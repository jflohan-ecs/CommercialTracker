import React from 'react';
import { useRoute } from 'wouter';
import Layout from '@/components/layout';
import AfpDetailView from '@/components/afp-detail-view';
import { AlertTriangle, Loader2 } from 'lucide-react';

const SubmissionDetail = () => {
  const [match, params] = useRoute<{ id: string }>('/submissions/:id');

  if (!match) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <AlertTriangle className="h-10 w-10 text-red-500 mb-4" />
          <h2 className="text-xl font-semibold text-gray-700 mb-2">Submission not found</h2>
          <p className="text-gray-500">The requested submission doesn't exist or you don't have access.</p>
        </div>
      </Layout>
    );
  }

  const submissionId = parseInt(params.id);

  if (isNaN(submissionId)) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <AlertTriangle className="h-10 w-10 text-red-500 mb-4" />
          <h2 className="text-xl font-semibold text-gray-700 mb-2">Invalid submission ID</h2>
          <p className="text-gray-500">The submission ID must be a valid number.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <AfpDetailView submissionId={submissionId} />
    </Layout>
  );
};

export default SubmissionDetail;
