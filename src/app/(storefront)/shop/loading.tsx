import { ProductGridSkeleton } from "@/components/products/product-card";

export default function Loading() {
  return (
    <>
      <div className="border-b border-line bg-mist">
        <div className="container-wide space-y-4 py-10">
          <div className="skeleton h-4 w-40" />
          <div className="skeleton h-10 w-72" />
        </div>
      </div>
      <div className="container-wide py-10" role="status" aria-label="Loading products">
        <ProductGridSkeleton />
      </div>
    </>
  );
}
