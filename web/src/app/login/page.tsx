"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { User, Phone, Lock, LogIn, Sparkles, AlertCircle, CheckCircle } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { user, login, register, setGuestMode, loading: authLoading } = useAuth();

  const [phone, setPhone] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [isRegistering, setIsRegistering] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // If already logged in, redirect to home page
  useEffect(() => {
    if (user) {
      router.push("/");
    }
  }, [user, router]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!phone || !password || (isRegistering && !name)) {
      setErrorMsg("يرجى ملء جميع الحقول المطلوبة للمتابعة.");
      return;
    }

    setLoading(true);
    try {
      if (isRegistering) {
        await register(phone, name, password);
        setSuccessMsg("تم إنشاء حسابك بنجاح! جاري التوجيه للرئيسية...");
      } else {
        await login(phone, password);
        setSuccessMsg("تم تسجيل الدخول بنجاح! جاري التوجيه للرئيسية...");
      }
      setTimeout(() => {
        router.push("/");
      }, 1500);
    } catch (err: any) {
      console.error("Auth error", err);
      const rawMessage = err.response?.data?.message;
      const displayMsg = Array.isArray(rawMessage) ? rawMessage[0] : rawMessage;

      if (!err.response) {
        setErrorMsg("تعذر الاتصال بالخادم. يرجى التحقق من اتصال الشبكة.");
      } else if (displayMsg === "كلمة المرور غير صحيحة" || displayMsg === "Incorrect password") {
        setErrorMsg("كلمة المرور التي أدخلتها غير صحيحة. يرجى إعادة المحاولة.");
      } else if (displayMsg === "اسم المستخدم غير موجود" || displayMsg === "User not found") {
        setErrorMsg("رقم الجوال المدخل غير مسجل لدينا. يرجى التأكد منه أو إنشاء حساب جديد.");
      } else if (displayMsg) {
        setErrorMsg(displayMsg);
      } else {
        setErrorMsg("فشلت عملية المصادقة. يرجى مراجعة المدخلات والتحاولة لاحقاً.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = () => {
    setGuestMode();
    router.push("/");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12 relative overflow-hidden">
      {/* Background radial glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent pointer-events-none" />

      <div className="max-w-md w-full space-y-8 bg-card-bg border border-border-color p-8 sm:p-10 rounded-3xl shadow-2xl relative z-10">
        {/* Brand Header */}
        <div className="text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-primary flex items-center justify-center mx-auto shadow-[0_4px_16px_rgba(234,179,8,0.3)]">
            <span className="text-background font-black text-2xl">سوم</span>
          </div>
          <h2 className="text-2xl font-black text-white">
            {isRegistering ? "إنشاء حساب جديد بالمنصة" : "أهلاً بك مجدداً في سووم 👋"}
          </h2>
          <p className="text-xs text-text-gray max-w-xs mx-auto leading-relaxed">
            {isRegistering
              ? "سجل حسابك الآن لتتمكن من المراسلة الفورية للسيارات والمعارض"
              : "سجل دخولك لتتمكن من تصفح الإعلانات وتفاوض البائعين"}
          </p>
        </div>

        {/* Form content */}
        <form onSubmit={handleAuth} className="space-y-6">
          {errorMsg && (
            <div className="flex gap-2.5 bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-xs text-right flex-row-reverse items-center animate-shake">
              <AlertCircle size={16} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex gap-2.5 bg-green-500/10 border border-green-500/20 text-green-400 p-4 rounded-xl text-xs text-right flex-row-reverse items-center animate-fade-in">
              <CheckCircle size={16} className="shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="space-y-4 text-right">
            {isRegistering && (
              <div>
                <label className="block text-xs font-bold text-text-gray mb-2">الاسم الكامل</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="أدخل اسمك الكامل"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-background border border-border-color rounded-xl py-3 pl-4 pr-10 text-sm text-white placeholder-text-muted focus:outline-none focus:border-primary text-right"
                    required
                  />
                  <User size={16} className="absolute top-3.5 right-3 text-text-muted" />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-text-gray mb-2">رقم الجوال</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="09xx xxx xxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-background border border-border-color rounded-xl py-3 pl-4 pr-10 text-sm text-white placeholder-text-muted focus:outline-none focus:border-primary text-right"
                  required
                />
                <Phone size={16} className="absolute top-3.5 right-3 text-text-muted" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-text-gray mb-2">كلمة المرور</label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="أدخل كلمة المرور الخاصة بك"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-background border border-border-color rounded-xl py-3 pl-4 pr-10 text-sm text-white placeholder-text-muted focus:outline-none focus:border-primary text-right"
                  required
                />
                <Lock size={16} className="absolute top-3.5 right-3 text-text-muted" />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-background font-black py-3.5 px-4 rounded-xl transition-all duration-300 transform hover:scale-[1.02] cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-background border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <LogIn size={18} />
                <span>{isRegistering ? "إنشاء الحساب" : "تسجيل الدخول"}</span>
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="relative flex items-center justify-center my-6">
          <div className="absolute w-full h-[1px] bg-slate-800" />
          <span className="relative bg-card-bg px-4 text-xs font-bold text-text-muted">أو</span>
        </div>

        {/* Bottom Toggle + Guest Link */}
        <div className="space-y-4">
          <button
            onClick={() => setIsRegistering(!isRegistering)}
            className="w-full py-3.5 px-4 rounded-xl border border-primary text-primary font-bold text-sm text-center hover:bg-primary/5 transition-colors cursor-pointer"
          >
            {isRegistering ? "لديك حساب؟ سجل دخولك الآن" : "إنشاء حساب جديد بالمنصة"}
          </button>

          <button
            onClick={handleGuest}
            className="w-full flex items-center justify-center gap-1.5 py-3 px-4 bg-transparent hover:bg-slate-800 text-text-gray font-bold text-xs rounded-xl border border-border-color border-dashed transition-colors cursor-pointer"
          >
            <Sparkles size={14} className="text-primary" />
            <span>تصفح كضيف وبدون تسجيل حساب</span>
          </button>
        </div>
      </div>
    </div>
  );
}
