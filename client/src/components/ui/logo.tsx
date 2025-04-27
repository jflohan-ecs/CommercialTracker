import React from "react";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

const Logo = ({ className, size = "md" }: LogoProps) => {
  const sizeClasses = {
    sm: "h-8",
    md: "h-10",
    lg: "h-12",
  };

  return (
    <div className={cn("flex items-center space-x-2", className)}>
      <svg
        className={cn("w-auto", sizeClasses[size])}
        viewBox="0 0 100 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M30 60C35 65 40 70 50 70C65 70 75 60 75 45C75 30 65 20 50 20C40 20 35 25 30 30"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M30 30C25 35 20 40 20 50C20 52.5 20.5 55 21.5 57.5"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M25 20C25 15 30 10 35 10C40 10 42.5 12.5 45 15"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M65 15C67.5 12.5 70 10 75 10C80 10 85 15 85 20"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M85 30C90 35 90 45 90 50C90 60 85 65 80 70"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
      <div>
        <h1 className={cn(
          "font-bold text-primary-500",
          size === "sm" ? "text-lg" : size === "md" ? "text-xl" : "text-2xl"
        )}>
          NEC4 AFP Analysis
        </h1>
        <p className={cn(
          "text-primary-100",
          size === "sm" ? "text-xs" : size === "md" ? "text-sm" : "text-base"
        )}>
          Integrated Project Delivery
        </p>
      </div>
    </div>
  );
};

export default Logo;
