import React from "react";
import { cn } from "@/lib/utils";
// Use relative path for assets
import effectusLogoPath from "../../assets/effectus-logo.jpg";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

const Logo = ({ className, size = "md" }: LogoProps) => {
  const sizeClasses = {
    sm: "h-8",
    md: "h-10",
    lg: "h-14",
  };

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <div className="text-center mb-2">
        <h1 className={cn(
          "font-bold text-primary-500",
          size === "sm" ? "text-lg" : size === "md" ? "text-xl" : "text-2xl"
        )}>
          NEC4 AfP Analyser
        </h1>
      </div>
      {/* Effectus Logo */}
      <img 
        src={effectusLogoPath} 
        alt="Effectus Logo" 
        className={cn("w-auto", sizeClasses[size])}
      />
    </div>
  );
};

export default Logo;
