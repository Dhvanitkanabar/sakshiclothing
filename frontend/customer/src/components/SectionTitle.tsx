import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface SectionTitleProps {
  title: string;
  viewAllTo?: string;
  viewAllLabel?: string;
  className?: string;
}

export const SectionTitle: React.FC<SectionTitleProps> = ({
  title,
  viewAllTo,
  viewAllLabel = 'View All',
  className = '',
}) => {
  return (
    <div className={`relative flex items-center justify-center mb-7 sm:mb-9 ${className}`}>
      <h2 className="sakshi-section-heading">
        <span className="sakshi-section-heading__line sakshi-section-heading__line--left" aria-hidden="true" />
        <span>{title}</span>
        <span className="sakshi-section-heading__line sakshi-section-heading__line--right" aria-hidden="true" />
      </h2>

      {viewAllTo && (
        <Link
          to={viewAllTo}
          className="hidden sm:inline-flex items-center gap-1.5 absolute right-0 top-1/2 -translate-y-1/2 h-9 px-4 rounded-full border border-[#6E1C2A] text-[#6E1C2A] text-[13px] font-medium hover:bg-[#FCEFE5] transition-colors"
        >
          <span>{viewAllLabel}</span>
          <ArrowRight size={14} strokeWidth={1.75} />
        </Link>
      )}
    </div>
  );
};

export default SectionTitle;
