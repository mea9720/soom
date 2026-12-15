"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import axios from "axios";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Search, MapPin, SlidersHorizontal, ArrowUpDown, Tag, Calendar, ShieldCheck, Sparkles, Fuel, RefreshCw, Timer, Gavel, Users } from "lucide-react";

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
  notes?: string;
  auctionStartTime?: string | null;
  auctionEndTime?: string | null;
}

const GOVERNORATES = [
  "الكل",
  "دمشق",
  "ريف دمشق",
  "حلب",
  "حمص",
  "حماة",
  "اللاذقية",
  "طرطوس",
  "السويداء",
  "درعا",
  "القنيطرة",
  "دير الزور",
  "الرقة",
  "الحسكة",
  "إدلب",
];

const API_URL = "http://localhost:3000";
const DEFAULT_CAR_IMG = "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?q=80&w=1000&auto=format&fit=crop";

// Subcomponent for each live auction card to handle its own timer and highest bid polling
const AuctionCard: React.FC<{ car: Car }> = ({ car }) => {
  const [highestBid, setHighestBid] = useState<number>(car.startingPrice);
  const [bidCount, setBidCount] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number } | null>(null);
  const [isEnded, setIsEnded] = useState<boolean>(false);
  const [isUpcoming, setIsUpcoming] = useState<boolean>(false);

  // Fetch highest bid and bid count
  useEffect(() => {
    const fetchBidData = async () => {
      try {
        const bidRes = await axios.get(`${API_URL}/bids/highest/${car.id}`);
        if (bidRes.data && bidRes.data.amount) {
          setHighestBid(bidRes.data.amount);
        }
        
        const historyRes = await axios.get(`${API_URL}/bids/history/${car.id}`);
        if (Array.isArray(historyRes.data)) {
          setBidCount(historyRes.data.length);
        }
      } catch (err) {
        console.error("Error fetching bids for card", car.id, err);
      }
    };

    fetchBidData();
    // Poll every 10 seconds for listing feed overview
    const interval = setInterval(fetchBidData, 10000);
    return () => clearInterval(interval);
  }, [car.id, car.startingPrice]);

  // Timer logic
  useEffect(() => {
    const endTimeStr = car.auctionEndTime;
    if (!endTimeStr) {
      setTimeLeft(null);
      return;
    }

    const updateTimer = () => {
      const now = new Date().getTime();
      const startTime = car.auctionStartTime ? new Date(car.auctionStartTime).getTime() : 0;
      const endTime = new Date(endTimeStr).getTime();

      let diff = 0;
      if (startTime > now) {
        setIsUpcoming(true);
        setIsEnded(false);
        diff = startTime - now;
      } else if (endTime > now) {
        setIsUpcoming(false);
        setIsEnded(false);
        diff = endTime - now;
      } else {
        setIsUpcoming(false);
        setIsEnded(true);
        setTimeLeft(null);
        return;
      }

      const totalSeconds = Math.floor(diff / 1000);
      const days = Math.floor(totalSeconds / (3600 * 24));
      const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      setTimeLeft({ days, hours, minutes, seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [car.auctionStartTime, car.auctionEndTime]);

  return (
    <Link
      href={`/auctions/${car.id}`}
      className="group bg-card-bg border border-border-color rounded-2xl overflow-hidden hover:border-slate-600 transition-all duration-300 flex flex-col h-full transform hover:-translate-y-1 hover:shadow-2xl"
    >
      {/* Image Gallery area */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-950">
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

        {/* Live Badge status */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
          {isEnded ? (
            <div className="bg-slate-900/90 border border-slate-700 backdrop-blur-sm text-text-gray text-[10px] font-bold py-1.5 px-3 rounded-lg flex items-center gap-1">
              <span>انتهى</span>
            </div>
          ) : isUpcoming ? (
            <div className="bg-blue-900/90 border border-blue-500/30 backdrop-blur-sm text-blue-300 text-[10px] font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 animate-pulse">
              <Calendar size={12} />
              <span>يبدأ قريباً</span>
            </div>
          ) : (
            <div className="bg-red-500 text-white text-[10px] font-black py-1.5 px-3 rounded-lg flex items-center gap-1.5 shadow-[0_0_12px_rgba(239,68,68,0.5)] animate-pulse">
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
              <span>مزاد نشط 🔴</span>
            </div>
          )}
        </div>

        {/* Governorate Location badge */}
        {car.location && (
          <div className="absolute bottom-3 right-3 bg-background/85 border border-border-color backdrop-blur-sm text-white text-[10px] font-bold py-1 px-2.5 rounded-lg flex items-center gap-1">
            <MapPin size={12} className="text-primary" />
            <span>{car.location}</span>
          </div>
        )}
      </div>

      {/* Info Body */}
      <div className="p-5 flex flex-col flex-1 text-right">
        <h3 className="text-white font-bold text-base leading-snug group-hover:text-primary transition-colors line-clamp-1 mb-1">
          {car.make} {car.model}
        </h3>

        {/* Specs summary */}
        <div className="flex flex-wrap gap-2 text-[10px] font-bold text-text-gray mb-4 mt-2 justify-start flex-row-reverse">
          <span className="flex items-center gap-1 bg-slate-900 border border-border-color py-0.5 px-1.5 rounded-md">
            <Calendar size={10} className="text-primary" />
            <span>{car.year}</span>
          </span>
          <span className="flex items-center gap-1 bg-slate-900 border border-border-color py-0.5 px-1.5 rounded-md">
            <Fuel size={10} className="text-primary" />
            <span>{car.transmission === "auto" ? "أوتو" : "عادي"}</span>
          </span>
          <span className="bg-slate-900 border border-border-color py-0.5 px-1.5 rounded-md">
            <span>{car.mileage?.toLocaleString()} كم</span>
          </span>
        </div>

        {/* Countdown Timer Display Panel */}
        <div className={`mt-2 mb-4 py-2 px-3 rounded-xl border flex items-center justify-between flex-row-reverse text-xs font-bold ${
          isEnded 
            ? "bg-slate-900/40 border-border-color text-text-gray" 
            : isUpcoming 
            ? "bg-blue-950/20 border-blue-900/40 text-blue-400" 
            : "bg-red-950/20 border-red-900/40 text-red-400"
        }`}>
          <div className="flex items-center gap-1.5 flex-row-reverse font-black">
            <Timer size={14} className={isUpcoming ? "text-blue-400" : isEnded ? "text-slate-400" : "text-red-400 animate-pulse"} />
            <span>{isUpcoming ? "يبدأ خلال:" : isEnded ? "الحالة:" : "ينتهي خلال:"}</span>
          </div>
          
          {isEnded ? (
            <span className="text-[10px] text-text-muted">مزاد منتهٍ</span>
          ) : timeLeft ? (
            <div className="flex items-center gap-1 font-mono text-xs text-white" dir="ltr">
              {timeLeft.days > 0 && (
                <div className="flex items-center gap-0.5">
                  <span className="bg-[#121620]/90 border border-white/5 px-1 rounded font-black text-white">{timeLeft.days}</span>
                  <span className="text-[8px] font-semibold text-slate-400 pr-1">ي</span>
                </div>
              )}
              <div className="flex items-center gap-0.5">
                <span className="bg-[#121620]/90 border border-white/5 px-1 rounded font-black text-white">{timeLeft.hours.toString().padStart(2, "0")}</span>
                <span className="text-[8px] font-semibold text-slate-400 pr-0.5">سا</span>
              </div>
              <span className="text-slate-700 font-bold">:</span>
              <div className="flex items-center gap-0.5">
                <span className={`bg-[#121620]/90 border border-white/5 px-1 rounded font-black ${isUpcoming ? "text-blue-400" : "text-red-400"}`}>{timeLeft.minutes.toString().padStart(2, "0")}</span>
                <span className="text-[8px] font-semibold text-slate-400 pr-0.5">د</span>
              </div>
              <span className="text-slate-700 font-bold">:</span>
              <div className="flex items-center gap-0.5">
                <span className="bg-[#121620]/90 border border-white/5 px-1 rounded font-black text-slate-300">{timeLeft.seconds.toString().padStart(2, "0")}</span>
                <span className="text-[8px] font-semibold text-slate-400 pr-0.5">ث</span>
              </div>
            </div>
          ) : (
            <span className="text-[10px] text-text-muted animate-pulse">جاري الحساب...</span>
          )}
        </div>

        <div className="h-[1px] bg-slate-800/80 my-2" />

        {/* Current Bids Info */}
        <div className="flex justify-between items-center mt-auto flex-row-reverse">
          <div className="text-right">
            <span className="text-[10px] block text-text-muted font-bold">
              {isEnded ? "المبلغ النهائي" : "المزايدة الحالية"}
            </span>
            <span className="text-primary font-black text-lg drop-shadow-[0_0_8px_rgba(234,179,8,0.2)]">
              ${highestBid?.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-1 bg-slate-900 border border-border-color py-1.5 px-3 rounded-xl text-xs font-bold text-white flex-row-reverse">
            <Gavel size={14} className="text-primary" />
            <span>{bidCount} مزايدات</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default function AuctionsPage() {
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter state
  const [searchText, setSearchText] = useState<string>("");
  const [selectedLocation, setSelectedLocation] = useState<string>("الكل");
  const [sortOrder, setSortOrder] = useState<"none" | "asc" | "desc">("none");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"active" | "upcoming" | "ended">("active");

  const fetchAuctions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${API_URL}/cars`);
      // Filter out only approved auctions
      const approvedAuctions = res.data.filter(
        (car: Car) => car.status === "APPROVED" && car.isAuction === true
      );
      setCars(approvedAuctions);
    } catch (err) {
      console.error("Failed to fetch auctions", err);
      setError("فشل جلب سيارات المزاد الحية. يرجى التحقق من اتصالك بالخادم.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAuctions();
  }, [fetchAuctions]);

  // Client side categorization based on local system time
  const getAuctionState = (car: Car) => {
    if (!car.auctionEndTime) return "ended";
    const now = new Date().getTime();
    const startTime = car.auctionStartTime ? new Date(car.auctionStartTime).getTime() : 0;
    const endTime = new Date(car.auctionEndTime).getTime();

    if (startTime > now) return "upcoming";
    if (endTime > now) return "active";
    return "ended";
  };

  const filteredCars = cars
    .filter((car) => {
      // 1. Auction state tab filter
      if (getAuctionState(car) !== activeTab) return false;

      // 2. Search Text filter
      const q = searchText.trim().toLowerCase();
      if (q) {
        const haystack = `${car.make} ${car.model} ${car.year}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      // 3. Location Filter
      if (selectedLocation !== "الكل") {
        if (!car.location || car.location !== selectedLocation) return false;
      }

      // 4. Price Limit
      if (maxPrice) {
        const parsed = parseFloat(maxPrice);
        if (!isNaN(parsed) && car.startingPrice > parsed) return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (sortOrder === "asc") return a.startingPrice - b.startingPrice;
      if (sortOrder === "desc") return b.startingPrice - a.startingPrice;
      return 0;
    });

  const clearFilters = () => {
    setSearchText("");
    setSelectedLocation("الكل");
    setSortOrder("none");
    setMaxPrice("");
  };

  const hasActiveFilters =
    searchText !== "" ||
    selectedLocation !== "الكل" ||
    sortOrder !== "none" ||
    maxPrice !== "";

  return (
    <div className="min-h-screen flex flex-col bg-background text-white">
      <Navbar />

      {/* Hero Banner header */}
      <header className="relative py-16 overflow-hidden border-b border-border-color bg-slate-950/40">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold mb-4">
            <Gavel size={14} />
            <span>مزادات حية تفاعلية 100%</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight mb-4">
            حلبة المزايدة <span className="text-primary drop-shadow-[0_0_15px_rgba(234,179,8,0.35)]">الرقمية السورية</span>
          </h1>
          <p className="text-text-gray text-sm sm:text-base max-w-xl mx-auto mb-2 leading-relaxed">
            اشترك في أقوى المزادات الحية على السيارات المميزة من مالكيها مباشرة أو المعارض. أمان كامل ومزايدات موثقة حية.
          </p>
        </div>
      </header>

      {/* Dynamic Auction Status Tabs selection */}
      <div className="bg-card-bg/40 border-b border-border-color py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-center gap-4 flex-row-reverse">
          <button
            onClick={() => setActiveTab("active")}
            className={`py-2 px-6 rounded-xl text-sm font-bold transition-all duration-200 cursor-pointer border flex items-center gap-2 ${
              activeTab === "active"
                ? "bg-red-500 border-red-500 text-white shadow-[0_4px_12px_rgba(239,68,68,0.2)]"
                : "bg-slate-900 border-border-color text-text-gray hover:text-white"
            }`}
          >
            <span className="w-2 h-2 bg-white rounded-full animate-ping" />
            <span>المزادات الحالية الجارية</span>
          </button>

          <button
            onClick={() => setActiveTab("upcoming")}
            className={`py-2 px-6 rounded-xl text-sm font-bold transition-all duration-200 cursor-pointer border flex items-center gap-2 ${
              activeTab === "upcoming"
                ? "bg-blue-600 border-blue-600 text-white shadow-[0_4px_12px_rgba(37,99,235,0.2)]"
                : "bg-slate-900 border-border-color text-text-gray hover:text-white"
            }`}
          >
            <Calendar size={14} />
            <span>المزادات القادمة</span>
          </button>

          <button
            onClick={() => setActiveTab("ended")}
            className={`py-2 px-6 rounded-xl text-sm font-bold transition-all duration-200 cursor-pointer border flex items-center gap-2 ${
              activeTab === "ended"
                ? "bg-slate-700 border-slate-700 text-white"
                : "bg-slate-900 border-border-color text-text-gray hover:text-white"
            }`}
          >
            <span>المزادات المنتهية</span>
          </button>
        </div>
      </div>

      {/* Main Grid content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Sidebar Filter Panel */}
          <aside className="lg:col-span-1 space-y-6">
            <div className="bg-card-bg border border-border-color p-6 rounded-2xl sticky top-28">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-border-color/60">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <SlidersHorizontal size={16} className="text-primary" />
                  <span>تصفية المزادات</span>
                </h2>
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="text-xs font-bold text-red-400 hover:text-red-300 transition-colors"
                  >
                    مسح
                  </button>
                )}
              </div>

              <div className="space-y-4">
                {/* Search Text */}
                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">اسم السيارة</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="مثال: كيا، مرسيدس..."
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      className="w-full bg-background border border-border-color rounded-xl py-3 pl-4 pr-10 text-xs text-white placeholder-text-muted focus:outline-none focus:border-primary text-right"
                    />
                    <Search size={14} className="absolute top-3.5 right-3 text-text-muted" />
                  </div>
                </div>

                {/* Locations Selection */}
                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">مكان السيارة (📍)</label>
                  <div className="relative">
                    <select
                      value={selectedLocation}
                      onChange={(e) => setSelectedLocation(e.target.value)}
                      className="w-full bg-background border border-border-color rounded-xl py-3 px-4 text-xs text-white focus:outline-none focus:border-primary appearance-none cursor-pointer text-right"
                    >
                      {GOVERNORATES.map((gov) => (
                        <option key={gov} value={gov} className="bg-card-bg">
                          {gov === "الكل" ? "كل المحافظات" : gov}
                        </option>
                      ))}
                    </select>
                    <MapPin size={14} className="absolute top-3.5 left-4 text-primary pointer-events-none" />
                  </div>
                </div>

                {/* Price sorting selection */}
                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">حسب السعر الافتتاحي</label>
                  <div className="relative">
                    <select
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value as any)}
                      className="w-full bg-background border border-border-color rounded-xl py-3 px-4 text-xs text-white focus:outline-none focus:border-primary appearance-none cursor-pointer text-right"
                    >
                      <option value="none" className="bg-card-bg">الترتيب الافتراضي</option>
                      <option value="asc" className="bg-card-bg">من الأقل للأعلى</option>
                      <option value="desc" className="bg-card-bg">من الأعلى للأقل</option>
                    </select>
                    <ArrowUpDown size={14} className="absolute top-3.5 left-4 text-primary pointer-events-none" />
                  </div>
                </div>

                {/* Max Price limits */}
                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">الحد الأقصى للسعر الابتدائي ($)</label>
                  <div className="relative">
                    <input
                      type="number"
                      placeholder="أقصى سعر ابتدائي..."
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      className="w-full bg-background border border-border-color rounded-xl py-3 pl-4 pr-10 text-xs text-white placeholder-text-muted focus:outline-none focus:border-primary text-right"
                    />
                    <Tag size={14} className="absolute top-3.5 right-3 text-text-muted" />
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* Grid Feed Panel */}
          <section className="lg:col-span-3 space-y-6">
            
            {/* Summary statistics */}
            <div className="flex justify-between items-center bg-card-bg/40 border border-border-color/60 py-4 px-6 rounded-2xl">
              <button
                onClick={fetchAuctions}
                className="flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-hover transition-colors"
              >
                <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
                <span>تحديث حركي</span>
              </button>
              <div className="text-xs font-bold text-text-gray">
                تم العثور على <span className="text-primary font-bold">{filteredCars.length}</span> سيارات مزاد نشطة
              </div>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 gap-4">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-text-gray font-bold text-xs">جاري تحميل ساحة المزادات الحية...</p>
              </div>
            ) : error ? (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-6 rounded-2xl text-center">
                <p className="font-bold mb-4">{error}</p>
                <button
                  onClick={fetchAuctions}
                  className="bg-red-500 text-white font-bold py-2 px-6 rounded-xl text-xs hover:bg-red-600 transition-colors"
                >
                  إعادة المحاولة
                </button>
              </div>
            ) : filteredCars.length === 0 ? (
              <div className="bg-card-bg border border-border-color p-12 rounded-3xl text-center space-y-4">
                <div className="w-14 h-14 bg-slate-900 border border-border-color rounded-2xl flex items-center justify-center mx-auto text-text-muted">
                  <Gavel size={26} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-white">لا توجد مزادات في هذا القسم</h3>
                  <p className="text-xs text-text-gray max-w-xs mx-auto">
                    لم نجد أي سيارات مزاد مطابقة حالياً. يرجى تصفح بقية التبويبات أو إزالة مرشحات التصفية.
                  </p>
                </div>
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="bg-primary hover:bg-primary-hover text-background font-bold py-2 px-5 rounded-xl text-xs transition-colors"
                  >
                    تصفير التصفية
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCars.map((car) => (
                  <AuctionCard key={car.id} car={car} />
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
