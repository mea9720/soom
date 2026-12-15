"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import { MapPin, Calendar, Fuel, ShieldCheck, MessageSquare, ArrowRight, User, CircleCheck, Info, Sparkles, Gauge, Compass, Palette, Wrench, Settings, Eye, Layers } from "lucide-react";

interface Car {
  id: string;
  make: string;
  model: string;
  year: number;
  mileage: number;
  vin?: string;
  transmission: string;
  notes?: string;
  startingPrice: number;
  images: string[];
  status: string;
  isAuction: boolean;
  location?: string;
  seatsType?: string;
  sunroof?: string;
  tiresCondition?: string;
  mirrors?: string;
  color?: string;
  trunkType?: string;
  engineSize?: string;
  driveModes?: string;
  usageType?: string;
  owner?: {
    id: string;
    name: string;
    phone: string;
    isShowroom?: boolean;
  };
}

const API_URL = "http://localhost:3000";
const DEFAULT_CAR_IMG = "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?q=80&w=1000&auto=format&fit=crop";

export default function CarDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [showAuthAlert, setShowAuthAlert] = useState<boolean>(false);

  useEffect(() => {
    if (!id) return;
    const fetchCarDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await axios.get(`${API_URL}/cars/${id}`);
        setCar(res.data);
      } catch (err) {
        console.error("Failed to load car details", err);
        setError("تعذر تحميل تفاصيل هذه السيارة. قد تكون غير متاحة أو تم بيعها.");
      } finally {
        setLoading(false);
      }
    };
    fetchCarDetails();
  }, [id]);

  const handleStartChat = async () => {
    if (!car || !car.owner) return;

    if (!user) {
      setShowAuthAlert(true);
      return;
    }

    if (user.id === car.owner.id) {
      alert("هذه سيارتك المعروضة، لا يمكنك مراسلة نفسك!");
      return;
    }

    setChatLoading(true);
    try {
      // Start or resume a conversation with the car owner
      const res = await axios.post(`${API_URL}/chat/conversations/start/${car.owner.id}`);
      const conversationId = res.data.id;
      // Redirect to the chat portal with this conversation open
      router.push(`/chat?convId=${conversationId}`);
    } catch (err) {
      console.error("Failed to initiate chat", err);
      alert("حدث خطأ أثناء محاولة بدء الدردشة. يرجى المحاولة مرة أخرى.");
    } finally {
      setChatLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-white">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center py-24 gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-text-gray font-semibold text-sm">جاري جلب تفاصيل السيارة والمواصفات...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !car) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-white">
        <Navbar />
        <div className="flex-1 max-w-lg w-full mx-auto px-4 py-24 text-center space-y-6">
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-6 rounded-2xl">
            <p className="font-bold">{error || "هذه السيارة غير موجودة بالمنصة."}</p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-primary text-background font-bold py-3 px-6 rounded-xl text-sm"
          >
            <ArrowRight size={18} />
            <span>العودة للمعروضات</span>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const specList = [
    { label: "الماركة والشركة", value: car.make, icon: <Compass size={14} className="text-primary shrink-0" /> },
    { label: "الموديل والفئة", value: car.model, icon: <Sparkles size={14} className="text-primary shrink-0" /> },
    { label: "سنة الصنع", value: car.year, icon: <Calendar size={14} className="text-primary shrink-0" /> },
    { label: "ناقل الحركة", value: car.transmission === "auto" ? "أوتوماتيك" : "عادي", icon: <Settings size={14} className="text-primary shrink-0" /> },
    { label: "الممشى الفعلي", value: `${car.mileage?.toLocaleString()} كم`, icon: <Gauge size={14} className="text-primary shrink-0" /> },
    { label: "الموقع (المحافظة)", value: car.location || "غير حدد", icon: <MapPin size={14} className="text-primary shrink-0" /> },
    { label: "نوع المقاعد", value: car.seatsType || "عادي", icon: <User size={14} className="text-primary shrink-0" /> },
    { label: "فتحة السقف", value: car.sunroof || "بدون فتحة", icon: <Compass size={14} className="text-primary shrink-0" /> },
    { label: "المرايا الجانبية", value: car.mirrors || "عادي", icon: <Eye size={14} className="text-primary shrink-0" /> },
    { label: "اللون الخارجي", value: car.color || "غير محدد", icon: <Palette size={14} className="text-primary shrink-0" /> },
    { label: "الصندوق الخلفي", value: car.trunkType || "عادي", icon: <Layers size={14} className="text-primary shrink-0" /> },
    { label: "سعة المحرك", value: car.engineSize ? `${car.engineSize} لتر` : "غير محدد", icon: <Wrench size={14} className="text-primary shrink-0" /> },
    { label: "وضعيات القيادة", value: car.driveModes || "عادي", icon: <Gauge size={14} className="text-primary shrink-0" /> },
    { label: "حالة الإطارات", value: car.tiresCondition ? `% ${car.tiresCondition}` : "غير محدد", icon: <Wrench size={14} className="text-primary shrink-0" /> },
    { label: "رقم الهيكل (VIN)", value: car.vin || "غير متوفر", icon: <Info size={14} className="text-primary shrink-0" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#0F1319] text-white" dir="rtl">
      <Navbar />
 
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* ── Breadcrumbs / Back navigation ── */}
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-[11px] font-black text-slate-400 hover:text-primary transition-colors flex-row"
          >
            <ArrowRight size={12} className="ml-1" />
            <span>العودة للمعروضات الرئيسية</span>
          </Link>
        </div>

        {/* ── Premium Luxury Title Header Section ── */}
        <div className="border-b border-white/5 pb-6 mb-8 text-right">
          <div className="flex flex-wrap items-center justify-between gap-4 flex-row-reverse">
            
            {/* Status & Trust Badges */}
            <div className="flex gap-2 flex-row-reverse">
              <span className="bg-[#121620]/60 border border-white/5 text-slate-300 text-[10px] font-black py-1 px-3 rounded-lg flex items-center gap-1.5 backdrop-blur-sm">
                <ShieldCheck size={12} className="text-primary" />
                <span>إعلان معتمد</span>
              </span>
              {car.owner?.isShowroom ? (
                <span className="bg-primary/5 border border-primary/20 text-primary text-[10px] font-black py-1 px-3 rounded-lg flex items-center gap-1.5 backdrop-blur-sm">
                  <Sparkles size={11} className="animate-pulse" />
                  <span>معرض موثق</span>
                </span>
              ) : (
                <span className="bg-white/5 border border-white/10 text-slate-400 text-[10px] font-black py-1 px-3 rounded-lg flex items-center gap-1.5 backdrop-blur-sm">
                  <User size={11} className="text-slate-400" />
                  <span>بائع شخصي</span>
                </span>
              )}
            </div>

            {/* Title & Quick Info */}
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                {car.make} {car.model}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 font-medium">
                <span className="flex items-center gap-1"><Calendar size={13} className="text-primary" /> سنة {car.year}</span>
                <span className="w-1 h-1 rounded-full bg-slate-700" />
                <span className="flex items-center gap-1"><Gauge size={13} className="text-primary" /> {car.mileage?.toLocaleString()} كم</span>
                <span className="w-1 h-1 rounded-full bg-slate-700" />
                <span className="flex items-center gap-1"><MapPin size={13} className="text-primary" /> {car.location || "سوريا"}</span>
              </div>
            </div>

          </div>
        </div>

        {/* ── Main Layout Grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* ──────────────────────────────────────────────────────── */}
          {/* RIGHT PANEL (lg:col-span-2) - Main Image, Notes, Specs */}
          {/* ──────────────────────────────────────────────────────── */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Main Showcase Gallery */}
            <div className="space-y-3.5">
              <div className="relative aspect-[16/9] w-full max-h-[380px] sm:max-h-[440px] rounded-2xl overflow-hidden bg-slate-950 border border-white/5 shadow-lg">
                <img
                  src={
                    car.images && car.images[activeImageIndex]
                      ? car.images[activeImageIndex].startsWith("http")
                        ? car.images[activeImageIndex]
                        : `${API_URL}${car.images[activeImageIndex]}`
                      : DEFAULT_CAR_IMG
                  }
                  alt={`${car.make} ${car.model}`}
                  className="w-full h-full object-cover"
                />
                
                {/* Image Counter Overlay */}
                {car.images && car.images.length > 0 && (
                  <div className="absolute bottom-4 right-4 bg-black/75 border border-white/10 backdrop-blur-md text-white text-[10px] font-black py-1.5 px-3 rounded-lg">
                    <span>صورة {activeImageIndex + 1} من {car.images.length}</span>
                  </div>
                )}
              </div>

              {/* Thumbnails Row */}
              {car.images && car.images.length > 1 && (
                <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none justify-start">
                  {car.images.map((img, index) => (
                    <button
                      key={index}
                      onClick={() => setActiveImageIndex(index)}
                      className={`relative aspect-[4/3] w-20 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition-all duration-200 ${
                        activeImageIndex === index ? "border-primary scale-[1.02] shadow-sm" : "border-white/5 hover:border-slate-600"
                      }`}
                    >
                      <img
                        src={img.startsWith("http") ? img : `${API_URL}${img}`}
                        alt="صورة مصغرة"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Condition Notes */}
            {car.notes && (
              <div className="bg-[#1A202C]/65 backdrop-blur-md border border-white/5 p-6 rounded-2xl space-y-3.5 text-right">
                <h3 className="text-white font-black text-sm border-r-2 border-primary pr-2.5">
                  بيانات حالة السيارة والملاحظات
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-300 font-medium whitespace-pre-line">
                  {car.notes}
                </p>
              </div>
            )}

            {/* Dense Specifications Grid */}
            <div className="bg-[#1A202C]/65 backdrop-blur-md border border-white/5 p-6 rounded-2xl space-y-5">
              <h3 className="text-white font-black text-sm border-r-2 border-primary pr-2.5 text-right mb-4">
                المواصفات والخيارات الفنية بالتفصيل
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {specList.map(
                  (spec, index) =>
                    spec.value && (
                      <div
                        key={index}
                        className="flex justify-between items-center py-2.5 px-3.5 rounded-xl border border-white/5 bg-[#121620]/30 text-xs"
                      >
                        <div className="flex items-center gap-2 flex-row-reverse text-white font-extrabold">
                          {spec.icon}
                          <span className="text-slate-400 font-semibold">{spec.label}</span>
                        </div>
                        <span className="text-white font-bold text-left">{spec.value}</span>
                      </div>
                    )
                )}
              </div>
            </div>

          </div>

          {/* ──────────────────────────────────────────────────────── */}
          {/* LEFT PANEL (lg:col-span-1) - Sticky Actions & Seller Card */}
          {/* ──────────────────────────────────────────────────────── */}
          <div className="lg:col-span-1 space-y-6 lg:sticky lg:top-24">
            
            {/* Direct Price & Sticky Actions Card */}
            <div className="bg-[#1A202C]/75 backdrop-blur-md border border-white/6 p-5 rounded-2xl space-y-5 shadow-sm text-right">
              
              <div className="flex justify-between items-center flex-row-reverse border-b border-white/5 pb-3">
                <span className="bg-primary/5 border border-primary/20 text-primary text-[9px] font-black py-0.5 px-2 rounded-md flex items-center gap-1">
                  <ShieldCheck size={10} />
                  <span>متاح للبيع</span>
                </span>
                <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wide">السعر المطلوب للبيع</span>
              </div>

              <div className="space-y-1">
                <div className="text-slate-400 text-xs font-semibold">سعر السيارة المباشر</div>
                <div className="flex items-baseline gap-1.5 flex-row-reverse justify-start">
                  <span className="text-2xl font-black text-white">${car.startingPrice?.toLocaleString()}</span>
                  <span className="text-[10px] text-primary font-black">دولار أمريكي</span>
                </div>
              </div>

              {/* Action Contact Button */}
              <button
                onClick={handleStartChat}
                disabled={chatLoading}
                className="w-full h-11 flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-yellow-500 hover:from-primary-hover hover:to-primary text-background font-black text-xs rounded-xl shadow-[0_4px_16px_rgba(234,179,8,0.12)] hover:shadow-[0_6px_20px_rgba(234,179,8,0.2)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 cursor-pointer disabled:opacity-50"
              >
                {chatLoading ? (
                  <div className="w-5 h-5 border-2 border-background border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <MessageSquare size={16} />
                    <span>تواصل ودردش مع البائع</span>
                  </>
                )}
              </button>
            </div>

            {/* Seller profile block */}
            {car.owner && (
              <div className="bg-[#1A202C]/65 border border-white/5 p-5 rounded-2xl space-y-3.5 text-right">
                <h4 className="text-slate-400 font-black text-[10px] border-r-2 border-primary pr-2">
                  بيانات صاحب الإعلان
                </h4>
                
                <div className="flex items-center gap-3 bg-[#121620]/45 border border-white/5 p-3 rounded-xl flex-row-reverse">
                  <div className="w-9 h-9 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center shrink-0">
                    <User size={18} className="text-primary" />
                  </div>
                  <div className="flex flex-col text-right flex-1 min-w-0">
                    <span className="text-xs font-black text-white leading-tight line-clamp-1">
                      {car.owner.name}
                    </span>
                    <span className="text-[9px] font-bold text-slate-400 mt-1">
                      {car.owner.isShowroom ? "صالة معرض معتمدة 🛡️" : "عضو بائع موثق"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Safety alert box */}
            <div className="flex gap-3 bg-[#1A202C]/40 border border-white/5 p-4 rounded-xl text-right flex-row-reverse">
              <Info className="text-primary shrink-0" size={18} />
              <div className="space-y-1">
                <h4 className="text-primary font-black text-[11px]">ملاحظة هامة للمشترين</h4>
                <p className="text-[10px] text-slate-400 leading-relaxed font-semibold">
                  ننصحك دائماً بمعاينة السيارة على أرض الواقع وفحص الحالة الفنية لها في أحد المراكز المعتمدة قبل إتمام أي عملية دفع أو تحويل مالي.
                </p>
              </div>
            </div>

          </div>

        </div>
      </main>
 
      {/* Guest Auth Alert Modal */}
      {showAuthAlert && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-card-bg border border-primary/25 rounded-2xl p-6 max-w-sm w-full text-center space-y-5 shadow-2xl animate-scale-up">
            <div className="w-14 h-14 bg-primary/10 border border-primary/20 rounded-full flex items-center justify-center mx-auto">
              <Sparkles size={26} className="text-primary animate-pulse" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-black text-white">تسجيل الدخول مطلوب 🔑</h3>
              <p className="text-[11px] text-slate-400 leading-relaxed font-semibold">
                عذراً، يجب عليك تسجيل الدخول أولاً لتتمكن من فتح محادثة مراسلة مباشرة والدردشة مع البائع أو صاحب المعرض.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => router.push("/login")}
                className="w-full h-10 flex items-center justify-center bg-primary text-background font-black text-xs rounded-xl cursor-pointer"
              >
                تسجيل الدخول الآن
              </button>
              <button
                onClick={() => setShowAuthAlert(false)}
                className="w-full h-10 flex items-center justify-center bg-transparent border border-white/10 hover:bg-slate-800 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
