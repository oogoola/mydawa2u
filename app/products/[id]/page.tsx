import { Suspense } from 'react';
import ProductDetailClient from './ProductDetailClient';

export default function ProductDetailPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading product...</div>}>
      <ProductDetailClient />
    </Suspense>
  );
}