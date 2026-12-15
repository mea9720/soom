"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useSocket } from "@/context/SocketContext";
import { Menu, X, MessageSquare, PlusCircle, LogIn, LogOut, User, Sparkles, Building2 } from "lucide-react";

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isGuest } = useAuth();
  const { unreadChatCount } = useSocket();
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const navigation = [
    { name: "الرئيسية", href: "/" },
    { name: "المزادات الحية", href: "/auctions" },
    { name: "المعارض المعتمدة", href: "/showrooms" },
  ];

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border-color">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo Section */}
          <div className="flex items-center">
            <Link href="/" className="flex flex-col items-center select-none">
              <span className="text-primary text-3xl font-extrabold tracking-wide drop-shadow-[0_0_8px_rgba(234,179,8,0.3)]">
                سوم
              </span>
              <span className="text-white text-xs tracking-[0.25em] font-semibold -mt-1">
                SOOM
              </span>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-7">
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`relative text-sm font-black transition-colors duration-200 py-2 ${
                    isActive ? "text-primary" : "text-text-gray hover:text-white"
                  }`}
                >
                  {item.name}
                  {isActive && (
                    <span className="absolute bottom-0 right-0 left-0 h-0.5 bg-primary rounded-full shadow-[0_0_8px_rgba(234,179,8,0.5)]" />
                  )}
                </Link>
              );
            })}
          </div>
 
          {/* Desktop Right Action Buttons */}
          <div className="hidden md:flex items-center gap-3.5">
            {user ? (
              <>
                {/* Add Car Button */}
                <Link
                  href="/add-car"
                  className="h-11 flex items-center justify-center gap-2 px-5 bg-gradient-to-r from-primary to-yellow-500 hover:from-primary-hover hover:to-primary text-background font-black text-xs rounded-xl shadow-[0_4px_16px_rgba(234,179,8,0.15)] hover:shadow-[0_6px_20px_rgba(234,179,8,0.25)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 shrink-0"
                >
                  <PlusCircle size={16} />
                  <span>أضف سيارة</span>
                </Link>

                {/* Chat Button with Badge */}
                <Link
                  href="/chat"
                  className="relative h-11 w-11 flex items-center justify-center bg-[#121620]/60 hover:bg-[#161B28] text-slate-300 hover:text-white rounded-xl border border-white/5 hover:border-white/15 transition-all duration-300 shrink-0"
                >
                  <MessageSquare size={18} className={unreadChatCount > 0 ? "text-primary animate-pulse" : ""} />
                  {unreadChatCount > 0 && (
                    <span className="absolute -top-1 -left-1 bg-red-500 text-white text-[9px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-lg ring-2 ring-slate-950 animate-bounce">
                      {unreadChatCount}
                    </span>
                  )}
                </Link>

                {/* User Dropdown/Profile info */}
                <div className="h-11 flex items-center gap-3 bg-[#121620]/60 px-4 rounded-xl border border-white/5 hover:border-white/10 transition-all duration-300">
                  <Link href="/profile" className="flex items-center gap-2.5 hover:opacity-85 transition-opacity">
                    <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/25 flex items-center justify-center shrink-0">
                      <User size={14} className="text-primary" />
                    </div>
                    <div className="flex flex-col text-right justify-center">
                      <span className="text-[11px] font-black text-white leading-tight line-clamp-1">
                        {user.name}
                      </span>
                      <span className="text-[9px] font-bold text-slate-400 leading-none mt-0.5">
                        {user.isShowroom ? "معرض موثق 🛡️" : "لوحة الحساب"}
                      </span>
                    </div>
                  </Link>
                  <div className="w-px h-5 bg-white/10" />
                  <button
                    onClick={handleLogout}
                    className="p-1 hover:text-red-400 text-slate-400 transition-colors duration-200 cursor-pointer shrink-0"
                    title="تسجيل الخروج"
                  >
                    <LogOut size={14} />
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Guest Mode Indicator */}
                {isGuest && (
                  <div className="h-11 flex items-center gap-1.5 px-4 bg-primary/5 border border-primary/25 rounded-xl text-primary text-[11px] font-black shrink-0">
                    <Sparkles size={13} className="animate-pulse" />
                    <span>تصفح كضيف</span>
                  </div>
                )}

                {/* Login Button */}
                <Link
                  href="/login"
                  className="h-11 flex items-center justify-center gap-2 px-6 bg-[#121620]/60 hover:bg-[#161B28] text-white font-black text-xs rounded-xl border border-white/5 hover:border-primary/30 transition-all duration-300 shrink-0 shadow-sm"
                >
                  <LogIn size={15} className="text-primary" />
                  <span>تسجيل الدخول</span>
                </Link>
              </>
            )}
          </div>

          {/* Hamburger Mobile Menu Trigger */}
          <div className="flex md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 bg-card-bg text-text-gray hover:text-white rounded-xl border border-border-color transition-colors duration-200"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-card-bg border-b border-border-color animate-fade-in">
          <div className="px-4 pt-2 pb-6 space-y-3">
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block py-3 px-4 rounded-xl text-base font-semibold transition-all duration-200 ${
                    isActive
                      ? "bg-primary text-background font-bold"
                      : "text-text-gray hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {item.name}
                </Link>
              );
            })}

            <div className="h-[1px] bg-border-color my-4" />

            {/* Mobile Actions Stack */}
            <div className="space-y-3 px-2">
              {user ? (
                <>
                  <Link href="/profile" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 py-2 px-2 hover:opacity-85 transition-opacity">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                      <User size={20} className="text-primary" />
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="text-sm font-bold text-white">{user.name}</span>
                      <span className="text-xs text-text-gray">
                        {user.isShowroom ? "معرض موثق 🛡️" : "لوحة الحساب"}
                      </span>
                    </div>
                  </Link>

                  <Link
                    href="/add-car"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 w-full bg-primary text-background font-bold py-3.5 px-4 rounded-xl shadow-lg"
                  >
                    <PlusCircle size={18} />
                    <span>أضف سيارة للبيع</span>
                  </Link>

                  <Link
                    href="/chat"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 w-full bg-slate-800 text-white font-semibold py-3.5 px-4 rounded-xl border border-border-color"
                  >
                    <MessageSquare size={18} />
                    <span>الرسائل والدردشات</span>
                    {unreadChatCount > 0 && (
                      <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                        {unreadChatCount} جديد
                      </span>
                    )}
                  </Link>

                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="flex items-center justify-center gap-2 w-full bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold py-3.5 px-4 rounded-xl border border-red-500/20 transition-all duration-200"
                  >
                    <LogOut size={18} />
                    <span>تسجيل الخروج</span>
                  </button>
                </>
              ) : (
                <>
                  {isGuest && (
                    <div className="flex items-center justify-center gap-1.5 py-3 px-4 bg-primary/10 border border-primary/20 rounded-xl text-primary text-sm font-bold">
                      <Sparkles size={16} />
                      <span>أنت تتصفح كضيف حالياً</span>
                    </div>
                  )}

                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 w-full bg-primary text-background font-bold py-3.5 px-4 rounded-xl shadow-lg"
                  >
                    <LogIn size={18} />
                    <span>تسجيل الدخول للمنصة</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};
