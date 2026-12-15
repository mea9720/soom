"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import axios from "axios";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  Search, MapPin, ArrowUpDown, Tag, Calendar,
  ShieldCheck, Fuel, RefreshCw, Gavel, Store,
  ChevronLeft, SlidersHorizontal, X
} from "lucide-react";

interface Car {
  id: string;
  make: string;
  model: string;
  year: number;
  mileage: number;
  transmission: string;
  startingPrice: number;
  images: string[];
  status: string;
  isAuction: boolean;
  location?: string;
  usageType?: string;
}

const GOVERNORATES = [
  "الكل", "دمشق", "ريف دمشق", "حلب", "حمص", "حماة",
  "اللاذقية", "طرطوس", "السويداء", "درعا", "القنيطرة",
  "دير الزور", "الرقة", "الحسكة", "إدلب",
];

const SORT_OPTIONS = [
  { value: "none", label: "الأحدث أولاً" },
  { value: "asc",  label: "السعر: تصاعدي" },
  { value: "desc", label: "السعر: تنازلي" },
];

const API_URL = "http://localhost:3000";
const DEFAULT_CAR_IMG = "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?q=80&w=800&auto=format&fit=crop";

export default function HomePage() {
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState<string>("");
  const [selectedLocation, setSelectedLocation] = useState<string>("الكل");
  const [sortOrder, setSortOrder] = useState<"none" | "asc" | "desc">("none");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [showFilters, setShowFilters] = useState<boolean>(false);

  const fetchCars = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${API_URL}/cars`);
      const approved = res.data.filter(
        (car: Car) => car.status === "APPROVED" && car.isAuction === false
      );
      setCars(approved);
    } catch {
      setError("تعذّر جلب البيانات. يرجى التحقق من الاتصال.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCars(); }, [fetchCars]);

  const filteredCars = cars
    .filter((car) => {
      const q = searchText.trim().toLowerCase();
      if (q && !`${car.make} ${car.model} ${car.year}`.toLowerCase().includes(q)) return false;
      if (selectedLocation !== "الكل" && car.location !== selectedLocation) return false;
      if (maxPrice && !isNaN(parseFloat(maxPrice)) && car.startingPrice > parseFloat(maxPrice)) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortOrder === "asc") return a.startingPrice - b.startingPrice;
      if (sortOrder === "desc") return b.startingPrice - a.startingPrice;
      return 0;
    });

  const hasActiveFilters = searchText !== "" || selectedLocation !== "الكل" || sortOrder !== "none" || maxPrice !== "";

  const clearFilters = () => {
    setSearchText(""); setSelectedLocation("الكل"); setSortOrder("none"); setMaxPrice("");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0F1319] text-white" dir="rtl">
      <Navbar />

      {/* ─── HERO SECTION ─── */}
      <header className="relative min-h-[500px] flex items-center justify-center overflow-hidden py-16">
        {/* Layered Luxury Background */}
        <div className="absolute inset-0 bg-slate-950" />
        {/* Soft Radial Ambient Glow */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-20%,rgba(234,179,8,0.12),transparent_60%)] pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_40%,rgba(234,179,8,0.03),transparent_40%)] pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_90%_70%,rgba(234,179,8,0.03),transparent_40%)] pointer-events-none" />
        
        {/* Bottom subtle linear border gradient */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        
        {/* High-end Geometric Grid Accent */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none mix-blend-overlay"
          style={{ 
            backgroundImage: `
              linear-gradient(to right, #ffffff 1px, transparent 1px),
              linear-gradient(to bottom, #ffffff 1px, transparent 1px)
            `,
            backgroundSize: '36px 36px' 
          }} 
        />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 w-full text-center z-10">

          {/* ── Dynamic Top Pulse Badge ── */}
          <div className="flex justify-center mb-6">
            <div className="inline-flex items-center gap-2 bg-[#1A202C]/60 backdrop-blur-md border border-white/5 rounded-full px-4 py-1.5 shadow-[0_4px_12px_rgba(0,0,0,0.2)]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              <span className="text-[10px] sm:text-[11px] font-black text-slate-300 tracking-wider">
                منصة مزادات السيارات الأولى والبيع المباشر في سوريا
              </span>
            </div>
          </div>

          {/* ── Main Dynamic Typography ── */}
          <div className="space-y-3 mb-6">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-white leading-tight">
              اعثر على سيارتك القادمة
            </h1>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-none">
              <span className="text-transparent bg-clip-text bg-gradient-to-l from-yellow-200 via-primary to-yellow-500 drop-shadow-[0_4px_20px_rgba(234,179,8,0.15)]">
                بأمان تام وضمان معتمد
              </span>
            </h2>
          </div>

          {/* ── Refined Subtitle ── */}
          <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto mb-10 leading-relaxed font-medium">
            تصفح آلاف المعروضات الفاخرة والاقتصادية • بيع مباشر أو مزادات حية تفاعلية بالكامل
          </p>

          {/* ── Modern Centered Integrated Search Bar ── */}
          <div className="max-w-xl mx-auto mb-10">
            <div className="group relative flex items-center bg-[#121620]/90 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.5)] hover:border-white/15 focus-within:border-primary/45 focus-within:shadow-[0_8px_32px_rgba(234,179,8,0.1)] transition-all duration-300">
              {/* Divider & Search Icon */}
              <div className="absolute right-0 top-0 bottom-0 w-14 flex items-center justify-center border-l border-white/5 pointer-events-none">
                <Search size={18} className="text-slate-400 group-focus-within:text-primary group-hover:scale-105 transition-all duration-300" />
              </div>
              
              <input
                type="text"
                placeholder="ابحث عن ماركة، موديل، سنة الصنع..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="flex-1 bg-transparent py-4 pr-16 pl-6 text-sm text-white placeholder-slate-500 focus:outline-none text-right font-medium"
              />

              {/* Clear search icon button */}
              {searchText && (
                <button
                  onClick={() => setSearchText("")}
                  className="shrink-0 ml-4 w-6 h-6 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center transition-colors"
                >
                  <X size={12} className="text-slate-400 hover:text-white" />
                </button>
              )}
            </div>
          </div>

          {/* ── Cohesive Premium Navigation Cards ── */}
          <div className="flex flex-col sm:flex-row justify-center items-stretch gap-6 max-w-xl mx-auto mb-12">
            <Link 
              href="/auctions" 
              className="w-full sm:w-1/2 group flex items-center gap-4 bg-[#121620]/70 hover:bg-[#161B28]/95 border border-white/5 hover:border-primary/35 rounded-2xl p-4.5 transition-all duration-300 shadow-sm hover:shadow-[0_12px_36px_rgba(234,179,8,0.06)] transform hover:-translate-y-1"
            >
              <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-all duration-300">
                <Gavel size={18} className="text-primary group-hover:scale-110 transition-transform" />
              </div>
              <div className="text-right flex-1">
                <div className="text-[14px] font-black text-white leading-tight mb-1 group-hover:text-primary transition-colors">المزادات الحية</div>
                <div className="text-[11px] text-slate-400 font-medium leading-normal">مزايدة فورية وحية مباشرة</div>
              </div>
              <ChevronLeft size={16} className="text-slate-500 group-hover:text-primary group-hover:-translate-x-1 transition-all mr-2" />
            </Link>

            <Link 
              href="/showrooms" 
              className="w-full sm:w-1/2 group flex items-center gap-4 bg-[#121620]/70 hover:bg-[#161B28]/95 border border-white/5 hover:border-primary/35 rounded-2xl p-4.5 transition-all duration-300 shadow-sm hover:shadow-[0_12px_36px_rgba(234,179,8,0.06)] transform hover:-translate-y-1"
            >
              <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-all duration-300">
                <Store size={18} className="text-primary group-hover:scale-110 transition-transform" />
              </div>
              <div className="text-right flex-1">
                <div className="text-[14px] font-black text-white leading-tight mb-1 group-hover:text-primary transition-colors">المعارض المعتمدة</div>
                <div className="text-[11px] text-slate-400 font-medium leading-normal">معارض موثقة ومرخصة رسمياً</div>
              </div>
              <ChevronLeft size={16} className="text-slate-500 group-hover:text-primary group-hover:-translate-x-1 transition-all mr-2" />
            </Link>
          </div>

          {/* ── Luxury Trust Strip ── */}
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 pt-4 border-t border-white/5">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 hover:text-slate-400 transition-colors">
              <ShieldCheck size={14} className="text-emerald-500" />
              <span>معاينة حقيقية وضمان معتمد</span>
            </div>
            <span className="hidden sm:inline w-1 h-1 rounded-full bg-slate-700" />
            <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 hover:text-slate-400 transition-colors">
              <MapPin size={14} className="text-primary" />
              <span>تغطية كاملة في 14 محافظة</span>
            </div>
            <span className="hidden sm:inline w-1 h-1 rounded-full bg-slate-700" />
            <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 hover:text-slate-400 transition-colors">
              <Gavel size={14} className="text-blue-400" />
              <span>مزايدة شفافة بدون عمولات خفية</span>
            </div>
          </div>

        </div>
      </header>

      {/* ─── MAIN CONTENT ─── */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6">

          {/* ─── SIDEBAR ─── */}
          <aside className="lg:w-60 xl:w-64 shrink-0">
            <div className="bg-[#1A202C] border border-white/8 rounded-2xl overflow-hidden sticky top-24">
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/6">
                <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-widest">فلترة</span>
                <div className="flex items-center gap-2">
                  {hasActiveFilters && (
                    <button onClick={clearFilters} className="text-[10px] font-bold text-red-400 hover:text-red-300 transition-colors flex items-center gap-1">
                      <X size={11} /> مسح
                    </button>
                  )}
                  <SlidersHorizontal size={14} className="text-primary" />
                </div>
              </div>

              <div className="p-4 space-y-4">
                {/* Governorate */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1.5">المحافظة</label>
                  <div className="relative">
                    <select
                      value={selectedLocation}
                      onChange={(e) => setSelectedLocation(e.target.value)}
                      className="w-full bg-[#0F1319] border border-white/8 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-primary/40 appearance-none cursor-pointer text-right"
                    >
                      {GOVERNORATES.map((gov) => (
                        <option key={gov} value={gov} className="bg-[#1A202C]">
                          {gov === "الكل" ? "كل المحافظات" : gov}
                        </option>
                      ))}
                    </select>
                    <MapPin size={13} className="absolute top-2.5 left-3 text-primary pointer-events-none" />
                  </div>
                </div>

                {/* Sort */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1.5">الترتيب</label>
                  <div className="relative">
                    <select
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value as any)}
                      className="w-full bg-[#0F1319] border border-white/8 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-primary/40 appearance-none cursor-pointer text-right"
                    >
                      {SORT_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value} className="bg-[#1A202C]">{o.label}</option>
                      ))}
                    </select>
                    <ArrowUpDown size={13} className="absolute top-2.5 left-3 text-primary pointer-events-none" />
                  </div>
                </div>

                {/* Max Price */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1.5">الحد الأقصى للسعر ($)</label>
                  <div className="relative">
                    <input
                      type="number"
                      placeholder="مثال: 20000"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      className="w-full bg-[#0F1319] border border-white/8 rounded-xl py-2 pr-3 pl-8 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-primary/40 text-right"
                    />
                    <Tag size={13} className="absolute top-2.5 left-3 text-slate-500 pointer-events-none" />
                  </div>
                </div>

                {/* Separator + Result count */}
                <div className="pt-2 border-t border-white/6">
                  <div className="text-[11px] text-slate-500 text-center">
                    <span className="text-primary font-black text-sm">{filteredCars.length}</span> نتيجة
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* ─── LISTINGS ─── */}
          <section className="flex-1 min-w-0">
            {/* Toolbar row */}
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={fetchCars}
                className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 hover:text-primary transition-colors"
              >
                <RefreshCw size={13} className={loading ? "animate-spin text-primary" : ""} />
                تحديث
              </button>
              <p className="text-[11px] text-slate-500">
                عرض <span className="text-white font-bold">{filteredCars.length}</span> من{" "}
                <span className="text-white font-bold">{cars.length}</span> سيارة
              </p>
            </div>

            {/* Grid */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-32 gap-4">
                <div className="w-9 h-9 border-[3px] border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-slate-500 text-xs">جارٍ التحميل...</p>
              </div>
            ) : error ? (
              <div className="bg-red-500/8 border border-red-500/15 text-red-400 p-6 rounded-2xl text-center text-sm">
                <p className="font-bold mb-3">{error}</p>
                <button onClick={fetchCars} className="bg-red-500 text-white font-bold py-1.5 px-5 rounded-lg text-xs">
                  إعادة المحاولة
                </button>
              </div>
            ) : filteredCars.length === 0 ? (
              <div className="bg-[#1A202C] border border-white/6 p-14 rounded-2xl text-center space-y-4">
                <Search size={30} className="mx-auto text-slate-600" />
                <h3 className="font-bold text-white text-base">لا توجد نتائج</h3>
                <p className="text-xs text-slate-500">جرّب تعديل معايير البحث أو مسح الفلتر</p>
                {hasActiveFilters && (
                  <button onClick={clearFilters} className="bg-primary/10 hover:bg-primary/15 border border-primary/20 text-primary font-bold py-2 px-5 rounded-xl text-xs transition-colors">
                    مسح كل الفلاتر
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredCars.map((car) => (
                  <Link
                    key={car.id}
                    href={`/cars/${car.id}`}
                    className="group bg-[#1A202C] border border-white/7 rounded-2xl overflow-hidden hover:border-white/15 transition-all duration-300 flex flex-col hover:-translate-y-0.5 hover:shadow-[0_8px_30px_rgba(0,0,0,0.35)]"
                  >
                    {/* Image */}
                    <div className="relative aspect-[16/10] overflow-hidden bg-slate-950">
                      <img
                        src={
                          car.images && car.images[0]
                            ? car.images[0].startsWith("http")
                              ? car.images[0]
                              : `${API_URL}${car.images[0]}`
                            : DEFAULT_CAR_IMG
                        }
                        alt={`${car.make} ${car.model}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                      {/* Badges */}
                      <div className="absolute top-2.5 right-2.5 flex gap-1.5">
                        <span className="bg-[#121620]/80 border border-white/5 text-slate-300 text-[10px] font-bold py-0.5 px-2 rounded-md flex items-center gap-1 backdrop-blur-sm">
                          <ShieldCheck size={10} className="text-primary" /> متاح للبيع
                        </span>
                      </div>
                      {car.location && (
                        <div className="absolute bottom-2.5 left-2.5 bg-black/70 border border-white/10 text-white text-[10px] font-bold py-0.5 px-2 rounded-md flex items-center gap-1 backdrop-blur-sm">
                          <MapPin size={10} className="text-primary" />
                          {car.location}
                        </div>
                      )}
                    </div>

                    {/* Body */}
                    <div className="p-4 flex flex-col flex-1 text-right">
                      <h3 className="text-white font-bold text-sm leading-snug group-hover:text-primary transition-colors line-clamp-1 mb-2">
                        {car.make} {car.model}
                      </h3>

                      {/* Specs */}
                      <div className="flex flex-wrap gap-1.5 mb-3 justify-end">
                        <span className="flex items-center gap-1 bg-white/4 border border-white/6 py-0.5 px-2 rounded-md text-[10px] font-semibold text-slate-400">
                          <Calendar size={10} className="text-primary" />
                          {car.year}
                        </span>
                        <span className="flex items-center gap-1 bg-white/4 border border-white/6 py-0.5 px-2 rounded-md text-[10px] font-semibold text-slate-400">
                          <Fuel size={10} className="text-primary" />
                          {car.transmission === "auto" ? "أوتو" : "عادي"}
                        </span>
                        {car.mileage > 0 && (
                          <span className="bg-white/4 border border-white/6 py-0.5 px-2 rounded-md text-[10px] font-semibold text-slate-400">
                            {car.mileage.toLocaleString()} كم
                          </span>
                        )}
                      </div>

                      <div className="h-px bg-white/5 mb-3" />

                      {/* Price Row */}
                      <div className="flex items-center justify-between flex-row-reverse mt-auto">
                        <div className="text-right">
                          <span className="text-[10px] text-slate-600 font-bold block">السعر المطلوب</span>
                          <span className="text-white font-black text-base">
                            ${car.startingPrice?.toLocaleString()}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-primary/80 group-hover:text-primary flex items-center gap-0.5 transition-colors">
                          التفاصيل <ChevronLeft size={13} />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
