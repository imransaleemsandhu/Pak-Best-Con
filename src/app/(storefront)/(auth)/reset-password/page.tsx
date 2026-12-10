import { redirect } from "next/navigation";

/** Password resets now happen in dialogs on /forgot-password (e-mailed code). Old reset links land there. */
export default function ResetPasswordPage() {
  redirect("/forgot-password");
}
