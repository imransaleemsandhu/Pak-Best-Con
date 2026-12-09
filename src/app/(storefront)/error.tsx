"use client";

import { RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function StorefrontError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="container-page flex flex-col items-center py-24 text-center" role="alert">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="text-h1 mt-2">This page could not be loaded</h1>
      <p className="mt-3 max-w-md text-ink-soft">Please try again. If the problem continues, contact our team{error.digest ? ` and quote reference ${error.digest}` : ""}.</p>
      <Button className="mt-8" onClick={reset}>
        <RotateCcw /> Try again
      </Button>
    </div>
  );
}
