import React from 'react';

interface SafeSectionProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'section' | 'div' | 'article' | 'aside' | 'main';
  children: React.ReactNode;
  className?: string;
}

export const SafeSection: React.FC<SafeSectionProps> = ({
  as: Component = 'section',
  children,
  className = '',
  style,
  ...rest
}) => {
  return (
    <Component
      className={`w-full ${className}`}
      style={{
        paddingLeft: 'max(1rem, var(--safe-left, 0px))',
        paddingRight: 'max(1rem, var(--safe-right, 0px))',
        ...style,
      }}
      {...rest}
    >
      {children}
    </Component>
  );
};

export default SafeSection;
