import React from "react";
import { cn } from "@/lib/utils";

type StatusType = 
  | "draft"
  | "submitted"
  | "under_review"
  | "clarification_needed"
  | "partially_approved"
  | "approved"
  | "rejected"
  | "missing_evidence"
  | "value_mismatch"
  | "potential_disallowed"
  | "duplicate_transaction"
  | "incorrect_format";

interface StatusBadgeProps {
  status: StatusType | string;
  className?: string;
}

const StatusBadge = ({ status, className }: StatusBadgeProps) => {
  const getStatusConfig = (status: string) => {
    switch (status) {
      case "draft":
        return {
          label: "Draft",
          bgColor: "bg-gray-100",
          textColor: "text-gray-800"
        };
      case "submitted":
        return {
          label: "Submitted",
          bgColor: "bg-blue-100",
          textColor: "text-blue-800"
        };
      case "under_review":
        return {
          label: "Under Review",
          bgColor: "bg-blue-100",
          textColor: "text-blue-800"
        };
      case "clarification_needed":
        return {
          label: "Clarification Needed",
          bgColor: "bg-yellow-100",
          textColor: "text-yellow-800"
        };
      case "partially_approved":
        return {
          label: "Partially Approved",
          bgColor: "bg-orange-100",
          textColor: "text-orange-800"
        };
      case "approved":
        return {
          label: "Approved",
          bgColor: "bg-green-100",
          textColor: "text-green-800"
        };
      case "rejected":
        return {
          label: "Rejected",
          bgColor: "bg-red-100",
          textColor: "text-red-800"
        };
      case "missing_evidence":
        return {
          label: "Missing Evidence",
          bgColor: "bg-yellow-100",
          textColor: "text-yellow-800"
        };
      case "value_mismatch":
        return {
          label: "Value Mismatch",
          bgColor: "bg-red-100",
          textColor: "text-red-800"
        };
      case "potential_disallowed":
        return {
          label: "Potential Disallowed",
          bgColor: "bg-red-100",
          textColor: "text-red-800"
        };
      case "duplicate_transaction":
        return {
          label: "Duplicate Transaction",
          bgColor: "bg-orange-100",
          textColor: "text-orange-800"
        };
      case "incorrect_format":
        return {
          label: "Incorrect Format",
          bgColor: "bg-gray-100",
          textColor: "text-gray-800"
        };
      default:
        return {
          label: status.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()),
          bgColor: "bg-gray-100",
          textColor: "text-gray-800"
        };
    }
  };

  const { label, bgColor, textColor } = getStatusConfig(status);

  return (
    <span className={cn(
      "px-2 inline-flex text-xs leading-5 font-semibold rounded-full", 
      bgColor, 
      textColor,
      className
    )}>
      {label}
    </span>
  );
};

export default StatusBadge;
