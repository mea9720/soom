"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import axios from "axios";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Search, Building2, MapPin, Phone, ShieldCheck, Sparkles, RefreshCw, Calendar } from "lucide-react";

interface Showroom {
  id: string;
  name: string;
  phone: string;
  avatar: string | null;
  coverImage: string | null;
  createdAt: string;
  isVerified: boolean;
}

const API_URL = "http://localhost:3000";
const DEFAULT_AVATAR = "https://images.unsplash.com/photo-1560179707-f14e90ef3623?q=80&w=400&auto=format&fit=crop";
const DEFAULT_COVER = "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?q=80&w=1000&auto=format&fit=crop";

export default function ShowroomsDirectoryPage() {
  const [showrooms, setShowrooms] = useState<Showroom[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState<string>("");

  const fetchShowrooms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${API_URL}/users/showrooms`);
      if (Array.isArray(res.data)) {
        setShowrooms(res.data);
      } else {
        setShowrooms([]);
      }
    } catch (err) {
      console.error("Failed to fetch showrooms", err);
      setError("فشل جلب معارض السيارات المعتمدة. يرجى التحقق من اتصالك بالخادم.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchShowrooms();
  }, [fetchShowrooms]);

  const filteredShowrooms = showrooms.filter((s) => {
    const q = searchText.trim().toLowerCase();
    if (!q) return true;
    return s.name.toLowerCase().includes(q) || s.phone.includes(q);
  });

  return (
    <div className="min-h-screen flex flex-col bg-background text-white">
      <Navbar />

      {/* Hero Header Area */}
      <header className="relative py-16 overflow-hidden border-b border-border-color bg-slate-950/40">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold mb-4">
            <Building2 size={14} />
            <span>صالات ومكاتب معتمدة وموثوقة</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight mb-4">
            دليل معارض <span className="text-primary drop-shadow-[0_0_15px_rgba(234,179,8,0.35)]">السيارات السورية</span>
          </h1>
          <p className="text-text-gray text-sm sm:text-base max-w-xl mx-auto mb-2 leading-relaxed">
            ابحث وتواصل مباشرة مع أفضل وأكبر صالات وعروض معارض السيارات الموثقة 100% بكافة المحافظات السورية. شراء موثق بدون عمولات.
          </p>
        </div>
      </header>

      {/* Main Content Feed Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Search and control section */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-card-bg/40 border border-border-color/60 py-4 px-6 rounded-2xl mb-8 flex-row-reverse">
          
          <div className="relative w-full md:w-96 text-right order-1 md:order-2">
            <input
              type="text"
              placeholder="ابحث عن معرض، رقم تواصل..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full bg-background border border-border-color rounded-xl py-3 pl-4 pr-10 text-xs text-white placeholder-text-muted focus:outline-none focus:border-primary text-right"
            />
            <Search size={14} className="absolute top-3.5 right-3 text-text-muted" />
          </div>

          <div className="flex items-center gap-4 justify-between w-full md:w-auto order-2 md:order-1 flex-row-reverse md:flex-row">
            <div className="text-xs font-bold text-text-gray">
              المعارض النشطة: <span className="text-primary font-bold">{filteredShowrooms.length}</span>
            </div>
            <button
              onClick={fetchShowrooms}
              className="flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-hover transition-colors"
            >
              <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
              <span>تحديث حركي</span>
            </button>
          </div>
        </div>

        {/* Directory Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-text-gray font-bold text-xs">جاري تحميل دليل صالات العرض الموثوقة...</p>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-6 rounded-2xl text-center">
            <p className="font-bold mb-4">{error}</p>
            <button
              onClick={fetchShowrooms}
              className="bg-red-500 text-white font-bold py-2 px-6 rounded-xl text-xs hover:bg-red-600 transition-colors"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : filteredShowrooms.length === 0 ? (
          <div className="bg-card-bg border border-border-color p-16 rounded-3xl text-center space-y-4">
            <div className="w-14 h-14 bg-slate-900 border border-border-color rounded-2xl flex items-center justify-center mx-auto text-text-muted">
              <Building2 size={26} />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">لا توجد معارض مطابقة للبحث</h3>
              <p className="text-xs text-text-gray max-w-xs mx-auto">
                يرجى تجربة معايير بحث أخرى أو إفراغ خانة البحث لعرض كافة الصالات المعتمدة.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredShowrooms.map((showroom) => (
              <Link
                key={showroom.id}
                href={`/showrooms/${showroom.id}`}
                className="group bg-card-bg border border-border-color rounded-2xl overflow-hidden hover:border-slate-600 transition-all duration-300 flex flex-col transform hover:-translate-y-1 hover:shadow-2xl text-right"
              >
                {/* Header Cover Banner */}
                <div className="relative h-28 bg-slate-950 w-full overflow-hidden">
                  <img
                    src={showroom.coverImage || DEFAULT_COVER}
                    alt={showroom.name}
                    className="w-full h-full object-cover opacity-45 group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-card-bg to-transparent" />
                </div>

                {/* Avatar and Info Body */}
                <div className="px-6 pb-6 relative flex flex-col flex-1 -mt-10">
                  <div className="relative w-16 h-16 rounded-full border-2 border-primary overflow-hidden bg-slate-900 mr-0 ml-auto shadow-lg mb-3">
                    <img
                      src={showroom.avatar || DEFAULT_AVATAR}
                      alt={showroom.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 justify-start flex-row-reverse mb-1">
                    <h3 className="text-white font-black text-base leading-snug group-hover:text-primary transition-colors">
                      {showroom.name}
                    </h3>
                    <span title="معرض موثق 🛡️">
                      <ShieldCheck size={16} className="text-primary fill-primary/10 shrink-0" />
                    </span>
                  </div>

                  <p className="text-text-muted text-[10px] font-bold mb-4">
                    تاريخ الانضمام: {new Date(showroom.createdAt).toLocaleDateString("ar-SY")}
                  </p>

                  <div className="h-[1px] bg-slate-800/80 my-2" />

                  {/* Showroom Contacts Info */}
                  <div className="space-y-2 mt-auto">
                    <div className="flex items-center gap-2 justify-start flex-row-reverse text-xs text-text-gray font-semibold">
                      <Phone size={14} className="text-primary" />
                      <span>اتصال مباشر: {showroom.phone}</span>
                    </div>
                  </div>

                  {/* Action Link indicator */}
                  <div className="mt-5 flex items-center justify-end text-xs font-bold text-primary group-hover:underline gap-1 flex-row-reverse">
                    <span>تصفح صالة العرض</span>
                    <span>←</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
