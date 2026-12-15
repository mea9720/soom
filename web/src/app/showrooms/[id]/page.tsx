"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import axios from "axios";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Search, Building2, MapPin, Phone, ShieldCheck, RefreshCw, Calendar, Tag, Gavel, Fuel } from "lucide-react";

interface ShowroomProfile {
  id: string;
  name: string;
  phone: string;
  avatar: string | null;
  coverImage: string | null;
  createdAt: string;
  isVerified: boolean;
}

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
}

const API_URL = "http://localhost:3000";
const DEFAULT_AVATAR = "https://images.unsplash.com/photo-1560179707-f14e90ef3623?q=80&w=400&auto=format&fit=crop";
const DEFAULT_COVER = "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?q=80&w=1000&auto=format&fit=crop";
const DEFAULT_CAR_IMG = "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?q=80&w=1000&auto=format&fit=crop";

export default function ShowroomDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [showroomId, setShowroomId] = useState<string | null>(null);
  const [profile, setProfile] = useState<ShowroomProfile | null>(null);
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<"direct" | "auction">("direct");

  // Unwrap route params
  useEffect(() => {
    params.then((p) => {
      setShowroomId(p.id);
    });
  }, [params]);

  const fetchShowroomData = useCallback(async () => {
    if (!showroomId) return;
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch Showroom profile details
      const profileRes = await axios.get(`${API_URL}/users/showrooms/${showroomId}`);
      setProfile(profileRes.data);

      // 2. Fetch showroom cars
      const carsRes = await axios.get(`${API_URL}/cars/showroom/${showroomId}`);
      if (Array.isArray(carsRes.data)) {
        setCars(carsRes.data);
      } else {
        setCars([]);
      }
    } catch (err: any) {
      console.error("Failed to fetch showroom profile details", err);
      setError("لم يتم العثور على صالة المعرض أو تعذر الاتصال بالخادم.");
    } finally {
      setLoading(false);
    }
  }, [showroomId]);

  useEffect(() => {
    if (showroomId) {
      fetchShowroomData();
    }
  }, [showroomId, fetchShowroomData]);

  const directCars = cars.filter((car) => car.isAuction === false);
  const auctionCars = cars.filter((car) => car.isAuction === true);

  const displayedCars = activeSubTab === "direct" ? directCars : auctionCars;

  return (
    <div className="min-h-screen flex flex-col bg-background text-white">
      <Navbar />

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center py-32 gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-text-gray font-bold text-sm">جاري تحميل بيانات صالة المعرض الموثقة...</p>
        </div>
      ) : error || !profile ? (
        <div className="flex-1 max-w-2xl mx-auto px-4 py-20 text-center space-y-6">
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-8 rounded-3xl">
            <h3 className="text-xl font-bold mb-3">عذراً، حدث خطأ أثناء التحميل</h3>
            <p className="text-sm text-text-gray">{error || "المعرض المطلوب غير متوفر حالياً."}</p>
          </div>
          <Link
            href="/showrooms"
            className="inline-block bg-primary hover:bg-primary-hover text-background font-bold py-3 px-8 rounded-xl text-sm transition-colors"
          >
            العودة لدليل المعارض
          </Link>
        </div>
      ) : (
        <div className="flex-1 flex flex-col">
          {/* Header Cover Banner */}
          <section className="relative h-64 sm:h-80 bg-slate-950 w-full overflow-hidden border-b border-border-color">
            <img
              src={profile.coverImage || DEFAULT_COVER}
              alt={profile.name}
              className="w-full h-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent pointer-events-none" />
          </section>

          {/* Profile Details summary card */}
          <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 relative -mt-20 mb-12">
            <div className="bg-card-bg border border-border-color p-6 sm:p-8 rounded-3xl shadow-2xl flex flex-col md:flex-row justify-between items-center gap-6 text-right md:flex-row-reverse">
              
              {/* Left Column info (Avatar + Title) */}
              <div className="flex flex-col md:flex-row items-center gap-4 text-center md:text-right md:flex-row-reverse w-full md:w-auto">
                <div className="relative w-24 h-24 rounded-full border-4 border-primary overflow-hidden bg-slate-900 shadow-xl shrink-0">
                  <img
                    src={profile.avatar || DEFAULT_AVATAR}
                    alt={profile.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1 mt-3 md:mt-0">
                  <div className="flex items-center gap-2 justify-center md:justify-end flex-row-reverse">
                    <h1 className="text-2xl sm:text-3xl font-black text-white">{profile.name}</h1>
                    <span title="معرض موثق 🛡️">
                      <ShieldCheck size={24} className="text-primary fill-primary/10 shrink-0" />
                    </span>
                  </div>
                  <p className="text-xs text-text-gray font-semibold flex items-center gap-1.5 justify-center md:justify-end flex-row-reverse">
                    <Calendar size={14} className="text-primary" />
                    <span>عضو موثق منذ: {new Date(profile.createdAt).toLocaleDateString("ar-SY")}</span>
                  </p>
                </div>
              </div>

              {/* Right Column contact actions */}
              <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                <a
                  href={`tel:${profile.phone}`}
                  className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-background font-bold py-3.5 px-6 rounded-xl transition-all duration-300 transform hover:scale-[1.02] shadow-[0_4px_12px_rgba(234,179,8,0.2)] text-sm"
                >
                  <Phone size={18} />
                  <span>اتصل بالمعرض: {profile.phone}</span>
                </a>
                
                <Link
                  href={`/chat?recipientId=${profile.id}`}
                  className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-bold py-3.5 px-6 rounded-xl border border-border-color transition-colors text-sm"
                >
                  <span>بدء دردشة تفاوض</span>
                </Link>
              </div>
            </div>
          </section>

          {/* Showroom Showcase Feed Tab section */}
          <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-20">
            {/* Showroom subtabs */}
            <div className="flex border-b border-border-color mb-8 justify-start flex-row-reverse">
              <button
                onClick={() => setActiveSubTab("direct")}
                className={`py-3 px-6 text-sm font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 flex-row-reverse ${
                  activeSubTab === "direct"
                    ? "border-primary text-primary"
                    : "border-transparent text-text-gray hover:text-white"
                }`}
              >
                <Tag size={16} />
                <span>البيع المباشر الفوري ({directCars.length})</span>
              </button>

              <button
                onClick={() => setActiveSubTab("auction")}
                className={`py-3 px-6 text-sm font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 flex-row-reverse ${
                  activeSubTab === "auction"
                    ? "border-primary text-primary"
                    : "border-transparent text-text-gray hover:text-white"
                }`}
              >
                <Gavel size={16} />
                <span>السيارات المعروضة في المزاد ({auctionCars.length})</span>
              </button>
            </div>

            {/* Cars Grid */}
            {displayedCars.length === 0 ? (
              <div className="bg-card-bg border border-border-color p-16 rounded-3xl text-center space-y-4">
                <div className="w-14 h-14 bg-slate-900 border border-border-color rounded-2xl flex items-center justify-center mx-auto text-text-muted">
                  <Building2 size={26} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-white">لا توجد سيارات معروضة حالياً</h3>
                  <p className="text-xs text-text-gray max-w-xs mx-auto">
                    لم يقم المعرض بإضافة سيارات نشطة معتمدة في هذا التبويب بعد. يمكنك مراجعة التبويب الآخر.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayedCars.map((car) => (
                  <Link
                    key={car.id}
                    href={`/cars/${car.id}`}
                    className="group bg-card-bg border border-border-color rounded-2xl overflow-hidden hover:border-slate-600 transition-all duration-300 flex flex-col h-full transform hover:-translate-y-1 hover:shadow-2xl text-right"
                  >
                    {/* Car Image wrapper */}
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
                      
                      {car.location && (
                        <div className="absolute bottom-3 right-3 bg-background/85 border border-border-color backdrop-blur-sm text-white text-[10px] font-bold py-1 px-2.5 rounded-lg flex items-center gap-1">
                          <MapPin size={12} className="text-primary" />
                          <span>{car.location}</span>
                        </div>
                      )}

                      <div className="absolute top-3 left-3">
                        {car.isAuction ? (
                          <span className="bg-red-500 text-white text-[9px] font-bold py-1 px-2.5 rounded-md animate-pulse">
                            مزاد حاسم
                          </span>
                        ) : (
                          <span className="bg-primary text-background text-[9px] font-bold py-1 px-2.5 rounded-md">
                            بيع فوري
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Info content */}
                    <div className="p-5 flex flex-col flex-1">
                      <h3 className="text-white font-bold text-base leading-snug group-hover:text-primary transition-colors line-clamp-1 mb-1">
                        {car.make} {car.model}
                      </h3>

                      {/* Key features info list */}
                      <div className="flex flex-wrap gap-2 text-[10px] font-bold text-text-gray mb-4 mt-2 justify-start flex-row-reverse">
                        <span className="flex items-center gap-0.5 bg-slate-900 border border-border-color py-0.5 px-1.5 rounded-md">
                          <Calendar size={10} className="text-primary" />
                          <span>{car.year}</span>
                        </span>
                        <span className="flex items-center gap-0.5 bg-slate-900 border border-border-color py-0.5 px-1.5 rounded-md">
                          <Fuel size={10} className="text-primary" />
                          <span>{car.transmission === "auto" ? "أوتو" : "عادي"}</span>
                        </span>
                        <span className="bg-slate-900 border border-border-color py-0.5 px-1.5 rounded-md">
                          <span>{car.mileage?.toLocaleString()} كم</span>
                        </span>
                      </div>

                      <div className="h-[1px] bg-slate-800/80 my-3" />

                      {/* Pricing section */}
                      <div className="flex justify-between items-center mt-auto flex-row-reverse">
                        <div className="text-right">
                          <span className="text-[10px] block text-text-muted font-bold">
                            {car.isAuction ? "السعر الابتدائي للمزاد" : "السعر المطلوب"}
                          </span>
                          <span className="text-white font-black text-lg">
                            ${car.startingPrice?.toLocaleString()}
                          </span>
                        </div>

                        <span className="text-xs font-bold text-primary group-hover:underline flex items-center gap-1 flex-row-reverse">
                          <span>تفاصيل الإعلان</span>
                          <span>←</span>
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </main>
        </div>
      )}

      <Footer />
    </div>
  );
}
