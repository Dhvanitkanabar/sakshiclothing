import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  backTo?: string;
  action?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  showBack = true,
  backTo,
  action,
  className = '',
}) => {
  const navigate = useNavigate();

  const handleBack = () => {
    if (backTo) {
      navigate(backTo);
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <header
      className={`w-full sticky top-0 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E8E5DF] z-[40] transition-colors ${className}`}
      style={{
        paddingTop: 'var(--safe-top, env(safe-area-inset-top, 0px))',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[60px] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {showBack && (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#1A1A1A] hover:bg-[#E8E5DF]/50 active:scale-95 transition-all shrink-0 min-h-[44px] min-w-[44px]"
            >
              <ArrowLeft size={20} />
            </button>
          )}
          <div className="truncate">
            <h1 className="text-base sm:text-lg font-serif font-semibold text-[#1A1A1A] truncate tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-[11px] text-[#6B7280] truncate font-sans">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action && (
          <div className="shrink-0 flex items-center gap-2">
            {action}
          </div>
        )}
      </div>
    </header>
  );
};

export default PageHeader;
