import React from 'react';

interface BottomSafeSpacerProps {
  extraHeight?: number;
  className?: string;
}

export const BottomSafeSpacer: React.FC<BottomSafeSpacerProps> = ({ extraHeight = 24, className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={`w-full pointer-events-none select-none shrink-0 ${className}`}
      style={{
        height: `calc(var(--bottom-nav-h, 60px) + var(--safe-bottom, 0px) + ${extraHeight}px)`,
      }}
    />
  );
};

export default BottomSafeSpacer;
