"use client";

import { useState } from "react";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { setUserRoleAction, setUserStatusAction } from "./user-actions";
import { ROLE_HELP, ROLE_LABEL, type RoleName } from "./user-roles";

type Role = RoleName;

/** Role picker; the change is confirmed in a dialog and enforced on the server. */
export function UserRoleControl({ id, role, name }: { id: string; role: Role; name: string }) {
  const { run } = useAdminAction();
  const [pending, setPending] = useState<Role | null>(null);
  return (
    <>
      <Field label="Role" hint={ROLE_HELP[role]} id="user-role">
        <Select
          id="user-role"
          value={role}
          onValueChange={(v) => v !== role && setPending(v as Role)}
          options={(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
        />
      </Field>
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(o) => !o && setPending(null)}
        title={`Make ${name} ${pending ? ROLE_LABEL[pending].toLowerCase() : ""}?`}
        description={pending ? `${ROLE_HELP[pending]} They will be signed out everywhere and get the new access at their next sign-in.` : undefined}
        confirmLabel="Change role"
        tone={pending === "ADMIN" ? "danger" : "primary"}
        onConfirm={async () => {
          if (pending) await run(() => setUserRoleAction(id, pending));
          setPending(null);
        }}
      />
    </>
  );
}

export function UserStatusButton({ id, status }: { id: string; status: "ACTIVE" | "DISABLED" }) {
  const { run } = useAdminAction();
  const disabling = status === "ACTIVE";
  return (
    <ConfirmDialog
      title={disabling ? "Deactivate this account?" : "Activate this account?"}
      description={disabling ? "The user is signed out everywhere and cannot sign in. Orders and history are kept." : "The user will be able to sign in again."}
      confirmLabel={disabling ? "Deactivate account" : "Activate account"}
      tone={disabling ? "danger" : "primary"}
      onConfirm={() => run(() => setUserStatusAction(id, disabling ? "DISABLED" : "ACTIVE"))}
      trigger={<Button variant={disabling ? "danger" : "secondary"}>{disabling ? "Deactivate account" : "Activate account"}</Button>}
    />
  );
}
