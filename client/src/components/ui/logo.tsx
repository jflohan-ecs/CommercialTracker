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
    <div className={cn("flex flex-col items-center", className)}>
      {/* Red logo (B2201D) styling */}
      <svg
        className={cn("w-auto mb-2", sizeClasses[size])}
        viewBox="0 0 950 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M110.5 75C83.5 75 70 86.5 70 120V180C70 213.5 83.5 225 110.5 225H180V195H120C100 195 100 186 100 180V120C100 113.5 100 105 120 105H180V75H110.5Z"
          fill="currentColor"
        />
        <path
          d="M197 75V225H227V165H257V135H227V105H277V75H197Z"
          fill="currentColor"
        />
        <path
          d="M297 75V225H327V165H357V135H327V105H377V75H297Z"
          fill="currentColor"
        />
        <path
          d="M478 75C451 75 437.5 86.5 437.5 120V180C437.5 213.5 451 225 478 225H527.5C554.5 225 568 213.5 568 180V120C568 86.5 554.5 75 527.5 75H478ZM488 105H517.5C537.5 105 537.5 113.5 537.5 120V180C537.5 186 537.5 195 517.5 195H488C468 195 468 186 468 180V120C468 113.5 468 105 488 105Z"
          fill="currentColor"
        />
        <path
          d="M603 75H583V225H613V150L653 225H683V75H653V150L613 75H603Z"
          fill="currentColor"
        />
        <path
          d="M723 75C696 75 682.5 86.5 682.5 120V180C682.5 213.5 696 225 723 225H772.5C799.5 225 813 213.5 813 180V135H733V165H783V180C783 186 783 195 763 195H733C713 195 713 186 713 180V120C713 113.5 713 105 733 105H763C783 105 783 113.5 783 120V130H813V120C813 86.5 799.5 75 772.5 75H723Z"
          fill="currentColor"
        />
        <path
          d="M833 75V105H863V225H893V105H923V75H833Z"
          fill="currentColor"
        />
        <path
          d="M903 150H933L963 225H933L903 150Z"
          fill="currentColor"
        />
        <path
          d="M923 150L893 75H923L953 150H923Z"
          fill="currentColor"
        />
      </svg>
      <div className="text-center">
        <h1 className={cn(
          "font-bold text-primary-500",
          size === "sm" ? "text-lg" : size === "md" ? "text-xl" : "text-2xl"
        )}>
          NEC4 AfP Analyser
        </h1>
      </div>
    </div>
  );
};

export default Logo;
