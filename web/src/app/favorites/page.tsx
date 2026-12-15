"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Heart, Search, MapPin, Tag, ShieldCheck, Sparkles, RefreshCw, LogIn } from "lucide-react";

interface FavoriteCar {
  id: string;
  title: string;
  location: string;
  image: string | null;
  images: string[];
  price: number;
  currency: string;
  timeLeft: string;
  isLive: boolean;
  status: string;
}

const API_URL = "http://localhost:3000";
const DEFAULT_CAR_IMG = "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?q=80&w=1000&auto=format&fit=crop";

export default function FavoritesPage() {
  const { user, token, loading: authLoading } = useAuth();
  const router = useRouter();
  const [favorites, setFavorites] = useState<FavoriteCar[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFavorites = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${API_URL}/favorites/my`);
      if (Array.isArray(res.data)) {
        setFavorites(res.data);
      } else {
        setFavorites([]);
      }
    } catch (err) {
      console.error("Failed to fetch favorites", err);
      setError("فشل تحميل قائمة تفضيلاتك الحالية. يرجى مراجعة الاتصال بالخادم.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchFavorites();
    }
  }, [token, fetchFavorites]);

  const toggleFavorite = async (carId: string) => {
    if (!token) return;
    try {
      await axios.post(`${API_URL}/favorites/toggle/${carId}`);
      // Optimistically remove from state for smooth UI transition
      setFavorites((prev) => prev.filter((fav) => fav.id !== carId));
    } catch (err) {
      console.error("Failed to toggle favorite", err);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-white">
        <Navbar />
        <div className="flex-grow flex flex-col items-center justify-center py-20 gap-4">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
        <Footer />
      </div>
    );
  }

  // If not logged in, prompt elegantly to login
  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-white">
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-20 flex flex-col items-center justify-center text-center">
          <div className="bg-card-bg border border-border-color p-10 rounded-3xl max-w-md shadow-2xl space-y-6">
            <div className="w-16 h-16 bg-slate-900 border border-border-color rounded-2xl flex items-center justify-center mx-auto text-primary">
              <Heart size={32} className="fill-primary/10" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-white">تحتاج لتسجيل الدخول أولاً</h3>
              <p className="text-sm text-text-gray leading-relaxed">
                لمشاهدة السيارات المفضلة وحفظ الإعلانات التي تثير اهتمامك لمراجعتها لاحقاً، يرجى تسجيل الدخول لحسابك.
              </p>
            </div>
            <Link
              href="/login"
              className="flex items-center justify-center gap-2 w-full bg-primary hover:bg-primary-hover text-background font-bold py-3.5 px-6 rounded-xl transition-colors text-sm shadow-[0_4px_12px_rgba(234,179,8,0.2)]"
            >
              <LogIn size={18} />
              <span>تسجيل الدخول للمنصة</span>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-white">
      <Navbar />

      {/* Hero Header Banner */}
      <header className="relative py-14 overflow-hidden border-b border-border-color bg-slate-950/40">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold mb-4">
            <Heart size={14} className="fill-primary/20" />
            <span>قائمتك الخاصة المفضلة</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight mb-4">
            سياراتي <span className="text-primary drop-shadow-[0_0_15px_rgba(234,179,8,0.35)]">المفضلة والمحفوظة</span>
          </h1>
          <p className="text-text-gray text-sm sm:text-base max-w-xl mx-auto mb-2 leading-relaxed">
            راقب تحديثات أسعار سيارات المزاد الجارية، أو احتفظ بإعلانات البيع المباشر المميزة التي نالت إعجابك وتود العودة إليها لشراء فوري.
          </p>
        </div>
      </header>

      {/* Main Grid content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Statistics bar */}
        <div className="flex justify-between items-center bg-card-bg/40 border border-border-color/60 py-4 px-6 rounded-2xl mb-8 flex-row-reverse">
          <button
            onClick={fetchFavorites}
            className="flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-hover transition-colors"
          >
            <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
            <span>تحديث حركي</span>
          </button>
          <div className="text-xs font-bold text-text-gray">
            عدد العناصر المفضلة: <span className="text-primary font-bold">{favorites.length}</span>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-text-gray font-bold text-xs">جاري تحميل تفضيلاتك الخاصة...</p>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-6 rounded-2xl text-center">
            <p className="font-bold mb-4">{error}</p>
            <button
              onClick={fetchFavorites}
              className="bg-red-500 text-white font-bold py-2 px-6 rounded-xl text-xs hover:bg-red-600 transition-colors"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : favorites.length === 0 ? (
          <div className="bg-card-bg border border-border-color p-16 rounded-3xl text-center space-y-4">
            <div className="w-14 h-14 bg-slate-900 border border-border-color rounded-2xl flex items-center justify-center mx-auto text-text-muted">
              <Heart size={26} />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">قائمة مفضلتك فارغة حالياً</h3>
              <p className="text-xs text-text-gray max-w-xs mx-auto">
                عند تصفحك للسيارات المتاحة، انقر على زر القلب في صفحة تفاصيل السيارة لحفظها هنا ومتابعتها.
              </p>
            </div>
            <Link
              href="/"
              className="inline-block bg-primary hover:bg-primary-hover text-background font-bold py-2.5 px-6 rounded-xl text-xs transition-colors"
            >
              استكشف السيارات المعروضة
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {favorites.map((fav) => (
              <div
                key={fav.id}
                className="group relative bg-card-bg border border-border-color rounded-2xl overflow-hidden hover:border-slate-600 transition-all duration-300 flex flex-col h-full transform hover:-translate-y-1 hover:shadow-2xl text-right"
              >
                {/* Heart Button inside card */}
                <button
                  onClick={() => toggleFavorite(fav.id)}
                  className="absolute top-3 left-3 z-10 p-2 rounded-xl bg-background/80 hover:bg-background backdrop-blur-sm border border-primary/20 text-primary transition-all duration-200 shadow-md cursor-pointer"
                  title="إزالة من المفضلة"
                >
                  <Heart size={16} className="fill-primary" />
                </button>

                {/* Car Link wrapping image and info */}
                <Link href={`/cars/${fav.id}`} className="flex flex-col h-full">
                  {/* Car Image Area */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-950">
                    <img
                      src={
                        fav.image
                          ? fav.image.startsWith("http")
                            ? fav.image
                            : `${API_URL}${fav.image}`
                          : DEFAULT_CAR_IMG
                      }
                      alt={fav.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />

                    {/* Status badge */}
                    <div className="absolute top-3 right-3">
                      {fav.isLive ? (
                        <span className="bg-primary text-background text-[9px] font-bold py-1 px-2.5 rounded-lg shadow-sm">
                          متاح ونشط
                        </span>
                      ) : (
                        <span className="bg-slate-700 text-text-gray text-[9px] font-bold py-1 px-2.5 rounded-lg">
                          غير متاح
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Info body */}
                  <div className="p-5 flex flex-col flex-1">
                    <h3 className="text-white font-bold text-base leading-snug group-hover:text-primary transition-colors line-clamp-1 mb-3">
                      {fav.title}
                    </h3>

                    <div className="h-[1px] bg-slate-800/80 my-3 mt-auto" />

                    {/* Price and Details info */}
                    <div className="flex justify-between items-center flex-row-reverse">
                      <div className="text-right">
                        <span className="text-[10px] block text-text-muted font-bold">آخر قيمة مزايدة/سعر</span>
                        <span className="text-white font-black text-lg">
                          {fav.currency}{fav.price?.toLocaleString()}
                        </span>
                      </div>

                      <span className="text-xs font-bold text-primary group-hover:underline flex items-center gap-1 flex-row-reverse">
                        <span>عرض الإعلان</span>
                        <span>←</span>
                      </span>
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
