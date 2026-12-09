"use server";

import { z } from "zod";
import { requireCustomer } from "@/lib/auth/guards";
import { parseOrThrow, runAction, type ActionResult } from "@/lib/errors";
import { toggleFavourite } from "@/services/favourites";

export async function toggleFavouriteAction(productId: string): Promise<ActionResult<{ favourited: boolean }>> {
  return runAction(async () => {
    const id = parseOrThrow(z.string().min(1).max(40), productId);
    const user = await requireCustomer();
    return toggleFavourite(user.id, id);
  });
}
