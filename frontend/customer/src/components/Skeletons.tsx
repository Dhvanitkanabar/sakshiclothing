import React from 'react';

export const ProductCardSkeleton: React.FC = () => (
  <div className="animate-pulse">
    <div className="aspect-[3/4] rounded-[10px] bg-[#FCEFE5] mb-2.5" />
    <div className="h-4 bg-[#FCEFE5] rounded w-3/4 mb-1.5" />
    <div className="h-4 bg-[#FCEFE5] rounded w-1/2" />
  </div>
);

export const ProductGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
    {Array.from({ length: count }).map((_, i) => (
      <ProductCardSkeleton key={i} />
    ))}
  </div>
);

export default ProductGridSkeleton;
