import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, adminEnabled, verifySessionValue } from "@/lib/admin/auth";
import { LoginForm } from "./LoginForm";

export default async function AdminLoginPage() {
  if (!adminEnabled()) notFound();
  if (verifySessionValue((await cookies()).get(ADMIN_COOKIE)?.value)) redirect("/admin/orders");
  return (
    <div className="mx-auto mt-10 max-w-sm rounded-xl border border-border bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold">ورود به پنل مدیریت</h1>
      <p className="mt-1 text-sm text-muted-foreground">توکن مدیریتی را وارد کنید.</p>
      <LoginForm />
    </div>
  );
}
