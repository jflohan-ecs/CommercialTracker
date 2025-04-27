import React from "react";
import { cn } from "@/lib/utils";

interface MatchProgressProps {
  percentage: number;
  className?: string;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
}

const MatchProgress = ({ 
  percentage,
  className,
  showLabel = true,
  size = "md"
}: MatchProgressProps) => {
  // Determine color based on percentage
  const getColor = (percentage: number) => {
    if (percentage >= 90) return "bg-green-500";
    if (percentage >= 70) return "bg-primary-500";
    if (percentage >= 50) return "bg-yellow-500";
    return "bg-red-500";
  };

  const barColor = getColor(percentage);
  
  const sizeClasses = {
    sm: "h-1.5 w-12",
    md: "h-2.5 w-16",
    lg: "h-3 w-24"
  };

  return (
    <div className={cn("flex items-center", className)}>
      <div className={cn("bg-gray-200 rounded-full mr-2", sizeClasses[size])}>
        <div 
          className={cn("h-full rounded-full", barColor)} 
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-sm text-gray-500">{percentage}%</span>
      )}
    </div>
  );
};

export default MatchProgress;
