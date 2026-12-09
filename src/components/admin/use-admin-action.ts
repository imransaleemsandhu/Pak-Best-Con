"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/errors";

/** Run a server action with consistent feedback: toast on success/failure, router refresh on success. */
export function useAdminAction() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const run = useCallback(
    async <T,>(fn: () => Promise<ActionResult<T>>, opts?: { success?: string; refresh?: boolean }): Promise<ActionResult<T>> => {
      setPending(true);
      try {
        const res = await fn();
        if (res.ok) {
          const msg = opts?.success ?? res.message;
          if (msg) toast.success(msg);
          if (opts?.refresh !== false) router.refresh();
        } else {
          toast.error(res.error);
        }
        return res;
      } catch {
        toast.error("Something went wrong. Please try again.");
        return { ok: false, error: "Something went wrong.", code: "INTERNAL" };
      } finally {
        setPending(false);
      }
    },
    [router],
  );
  return { run, pending };
}
