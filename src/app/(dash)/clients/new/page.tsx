import { getCurrentTherapist } from "@/lib/session";
import NewClientForm from "@/components/NewClientForm";

export const metadata = { title: "افزودن مراجع" };

export default async function NewClientPage() {
  const t = await getCurrentTherapist();
  if (!t) return null;
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-1 text-xl font-black text-slate-900">افزودن مراجع جدید</h1>
      <p className="mb-5 text-sm text-slate-500">
        اطلاعات حداقلی را وارد کنید. شماره موبایل به‌صورت رمزنگاری‌شده ذخیره می‌شود و در لینک‌های ارسالی از نام
        کامل مراجع استفاده نمی‌شود.
      </p>
      <NewClientForm />
    </div>
  );
}
