"use client";

import { useEffect } from "react";

/**
 * ثبت Service Worker — فقط برای فرم‌های مراجع (آفلاین‌مقاوم، ۹.۳)
 * در محیط توسعه هم امن است: فقط GETهای /assess/ و دارایی‌های استاتیک را مدیریت می‌کند.
 */
export default function SwRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // ثبت ناموفق؛ فرم بدون قابلیت آفلاین هم کار می‌کند
      });
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
