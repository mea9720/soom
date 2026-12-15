"use client";

import React, { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import io, { Socket } from "socket.io-client";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import { 
  MapPin, Calendar, Fuel, ShieldCheck, MessageSquare, ArrowRight, User, 
  CircleCheck, Info, Sparkles, Gauge, Compass, Palette, Wrench, Settings, 
  Eye, Layers, Timer, Gavel, Users, Send, CornerDownLeft, Volume2, X, Phone,
  Share2
} from "lucide-react";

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
  auctionStartTime?: string | null;
  auctionEndTime?: string | null;
  owner?: {
    id: string;
    name: string;
    phone: string;
    isShowroom?: boolean;
  };
}

interface Bid {
  id: string;
  amount: number;
  timestamp: string;
  user: {
    id: string;
    name: string;
    phone: string;
  };
}

interface Question {
  id: string;
  content: string;
  reply: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
  };
}

const API_URL = "http://localhost:3000";
const DEFAULT_CAR_IMG = "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?q=80&w=1000&auto=format&fit=crop";

export default function AuctionDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  
  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  
  const [currentBid, setCurrentBid] = useState<number>(0);
  const [bids, setBids] = useState<Bid[]>([]);
  const [liveViewers, setLiveViewers] = useState<number>(1);
  const [timeLeft, setTimeLeft] = useState({ hours: "00", minutes: "00", seconds: "00" });
  const [isEnded, setIsEnded] = useState<boolean>(false);
  const [isUpcoming, setIsUpcoming] = useState<boolean>(false);
  const [upcomingTimeLeft, setUpcomingTimeLeft] = useState<string>("");
  
  // Custom Bid inputs
  const [customBid, setCustomBid] = useState<string>("");
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [pendingBidAmount, setPendingBidAmount] = useState<number>(0);
  
  // Custom alerts/errors
  const [alertMessage, setAlertMessage] = useState<{ title: string; body: string } | null>(null);
  const [showAuthAlert, setShowAuthAlert] = useState<boolean>(false);
  
  // Real-time notifications and socket ref
  const socketRef = useRef<Socket | null>(null);
  const [bidFlash, setBidFlash] = useState<boolean>(false);
  const [lastBidMessage, setLastBidMessage] = useState<string | null>(null);
  
  // Discussion states
  const [questions, setQuestions] = useState<Question[]>([]);
  const [newQuestion, setNewQuestion] = useState<string>("");
  const [replyInput, setReplyInput] = useState<{ [qId: string]: string }>({});
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [submittingQuestion, setSubmittingQuestion] = useState<boolean>(false);
  const [submittingReply, setSubmittingReply] = useState<boolean>(false);

  // Bidder contact popup
  const [selectedBidder, setSelectedBidder] = useState<Bid["user"] | null>(null);

  // Share link states
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  // Handle link sharing
  const handleShare = async () => {
    const shareData = {
      title: `مزاد حامي: ${car?.make} ${car?.model} | سوم`,
      text: `شاهد تفاصيل مزاد سيارة ${car?.make} ${car?.model} (${car?.year}) الحالية على سوم. السعر الحالي: $${currentBid.toLocaleString()}!`,
      url: window.location.href,
    };

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.log("تم إلغاء المشاركة أو حدث خطأ:", err);
      }
    } else {
      setShowShareModal(true);
    }
  };

  const handleCopyLink = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Fetch initial REST data
  useEffect(() => {
    if (!id) return;

    const fetchCarDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await axios.get(`${API_URL}/cars/${id}`);
        setCar(res.data);
        
        // Fetch highest bid
        const bidRes = await axios.get(`${API_URL}/bids/highest/${id}`);
        setCurrentBid(Math.max(res.data.startingPrice, bidRes.data.amount || 0));
        
        // Fetch history
        const historyRes = await axios.get(`${API_URL}/bids/history/${id}`);
        // Map bidder → user for consistency
        const rawBids = historyRes.data || [];
        const mappedBids = rawBids.map((b: any) => ({
          ...b,
          user: b.user ?? b.bidder ?? { id: b.bidderId || '', name: 'مقدم عرض', phone: '' },
          timestamp: b.timestamp ?? b.createdAt,
        }));
        setBids(mappedBids);

        // Fetch questions
        const questionsRes = await axios.get(`${API_URL}/cars/${id}/questions`);
        setQuestions(questionsRes.data || []);
      } catch (err) {
        console.error("Failed to load auction details", err);
        setError("تعذر تحميل تفاصيل هذا المزاد. قد يكون غير متاح حالياً.");
      } finally {
        setLoading(false);
      }
    };

    fetchCarDetails();
  }, [id]);

  // Set up WebSocket Connection
  useEffect(() => {
    if (!id || !car) return;

    socketRef.current = io(`${API_URL}/auctions`, {
      transports: ["websocket"],
    });

    socketRef.current.on("connect", () => {
      socketRef.current?.emit("joinAuction", { auctionId: id });
    });

    socketRef.current.on("currentBid", (data: { amount: number }) => {
      setCurrentBid((prev) => Math.max(prev, data.amount));
    });

    socketRef.current.on("liveViewers", (data: { count: number }) => {
      setLiveViewers(data.count || 1);
    });

    socketRef.current.on("bidUpdated", (data: { newBidAmount: number, bidderId: string, timestamp: string }) => {
      setCurrentBid((prev) => Math.max(prev, data.newBidAmount));
      
      // Refetch history to get user details for the new bid
      axios.get(`${API_URL}/bids/history/${id}`)
        .then((res) => {
          const rawBids = res.data || [];
          const mappedBids = rawBids.map((b: any) => ({
            ...b,
            user: b.user ?? b.bidder ?? { id: b.bidderId || '', name: 'مقدم عرض', phone: '' },
            timestamp: b.timestamp ?? b.createdAt,
          }));
          setBids(mappedBids);
        })
        .catch((e) => console.error("Failed to update bids history log", e));

      // Trigger flash effect and banner
      setLastBidMessage(`🔥 تم تقديم عرض جديد بقيمة $${data.newBidAmount.toLocaleString()}`);
      setBidFlash(true);
      setTimeout(() => setBidFlash(false), 2000);
      
      // Auto close bid notification banner after 4.5 seconds
      setTimeout(() => setLastBidMessage(null), 4500);
    });

    socketRef.current.on("questionAdded", (data: any) => {
      setQuestions((prev) => {
        if (prev.some((q) => q.id === data.id)) return prev;
        return [...prev, data];
      });
    });

    socketRef.current.on("questionReplied", (data: any) => {
      setQuestions((prev) => prev.map((q) => (q.id === data.id ? data : q)));
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.emit("leaveAuction", { auctionId: id });
        socketRef.current.disconnect();
      }
    };
  }, [id, car]);

  // Countdown timer clock
  useEffect(() => {
    if (!car || !car.auctionEndTime) return;

    const timer = setInterval(() => {
      const now = new Date().getTime();
      const startTime = car.auctionStartTime ? new Date(car.auctionStartTime).getTime() : 0;
      const endTime = car.auctionEndTime ? new Date(car.auctionEndTime).getTime() : 0;

      if (startTime > now) {
        setIsUpcoming(true);
        setIsEnded(false);
        const diff = startTime - now;
        const totalSeconds = Math.floor(diff / 1000);
        const days = Math.floor(totalSeconds / (3600 * 24));
        const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        
        const parts = [];
        if (days > 0) parts.push(`${days} يوم`);
        if (hours > 0 || days > 0) parts.push(`${hours} ساعة`);
        parts.push(`${minutes} دقيقة`);
        parts.push(`${seconds} ثانية`);
        setUpcomingTimeLeft(parts.join(" و "));
      } else if (endTime > now) {
        setIsUpcoming(false);
        setIsEnded(false);
        const diff = endTime - now;
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        setTimeLeft({
          hours: hours.toString().padStart(2, "0"),
          minutes: minutes.toString().padStart(2, "0"),
          seconds: seconds.toString().padStart(2, "0"),
        });
      } else {
        setIsUpcoming(false);
        setIsEnded(true);
        setTimeLeft({ hours: "00", minutes: "00", seconds: "00" });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [car]);

  // Custom price offer submission
  const handleCustomBidSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setShowAuthAlert(true);
      return;
    }
    if (isEnded) {
      setAlertMessage({ title: "انتهى المزاد 🏁", body: "عذراً، هذا المزاد قد انتهى مسبقاً ولا يقبل أي مزايدات جديدة." });
      return;
    }
    if (isUpcoming) {
      setAlertMessage({ title: "المزاد لم يبدأ بعد ⏳", body: "لا يمكن تقديم عروض أسعار على السيارات قبل انطلاق الموعد الرسمي للمزاد." });
      return;
    }

    const amountNum = parseInt(customBid.replace(/,/g, ""));
    if (!amountNum || isNaN(amountNum) || amountNum <= 0) {
      setAlertMessage({ 
        title: "مبلغ غير صالح ⚠️", 
        body: "الرجاء إدخال مبلغ صحيح أكبر من الصفر" 
      });
      return;
    }

    setPendingBidAmount(amountNum);
    setShowConfirmModal(true);
  };

  const confirmPlaceBid = () => {
    if (!socketRef.current || !user) return;

    socketRef.current.emit(
      "placeBid",
      {
        auctionId: id,
        userId: user.id,
        amount: pendingBidAmount,
      },
      (res: any) => {
        if (res && res.status === "error") {
          setAlertMessage({ title: "فشلت المزايدة ❌", body: res.message || "حدث خطأ غير متوقع أثناء إرسال المزايدة." });
        } else {
          // Success, reset input
          setCustomBid("");
        }
      }
    );
    setShowConfirmModal(false);
  };

  // Questions and Replies
  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;

    if (!user) {
      setShowAuthAlert(true);
      return;
    }

    setSubmittingQuestion(true);
    try {
      const res = await axios.post(`${API_URL}/cars/${id}/questions`, {
        content: newQuestion.trim()
      });
      setQuestions((prev) => {
        if (prev.some((q) => q.id === res.data.id)) return prev;
        return [...prev, res.data];
      });
      setNewQuestion("");
    } catch (err: any) {
      const errMsg = err.response?.data?.message || "فشلت عملية إرسال السؤال.";
      setAlertMessage({ title: "خطأ في الإرسال ⚠️", body: Array.isArray(errMsg) ? errMsg[0] : errMsg });
    } finally {
      setSubmittingQuestion(false);
    }
  };

  const handleAddReply = async (questionId: string) => {
    const text = replyInput[questionId]?.trim();
    if (!text) return;

    setSubmittingReply(true);
    try {
      const res = await axios.patch(`${API_URL}/cars/${id}/questions/${questionId}/reply`, {
        reply: text
      });
      setQuestions((prev) => prev.map((q) => (q.id === questionId ? res.data : q)));
      setReplyInput((prev) => ({ ...prev, [questionId]: "" }));
      setReplyingToId(null);
    } catch (err: any) {
      const errMsg = err.response?.data?.message || "فشلت عملية إرسال الرد.";
      setAlertMessage({ title: "خطأ في الإرسال ⚠️", body: Array.isArray(errMsg) ? errMsg[0] : errMsg });
    } finally {
      setSubmittingReply(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0F1319] text-white">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center py-24 gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-text-gray font-semibold text-sm">جاري الربط مع خادم المزايدة والعداد الزمني...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !car) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0F1319] text-white">
        <Navbar />
        <div className="flex-1 max-w-lg w-full mx-auto px-4 py-24 text-center space-y-6">
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-6 rounded-2xl">
            <p className="font-bold">{error || "هذا المزاد غير موجود بالمنصة."}</p>
          </div>
          <Link
            href="/auctions"
            className="inline-flex items-center gap-2 bg-primary text-background font-black py-3 px-6 rounded-xl text-sm cursor-pointer"
          >
            <ArrowRight size={18} />
            <span>العودة لساحة المزادات</span>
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
    { label: "الموقع (المحافظة)", value: car.location || "سوريا", icon: <MapPin size={14} className="text-primary shrink-0" /> },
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
    <div className={`min-h-screen flex flex-col bg-[#0F1319] text-white transition-all duration-300 ${bidFlash ? "ring-8 ring-primary/80 ring-inset" : ""}`} dir="rtl">
      <Navbar />

      {/* Floating Real-time Bid Notification Banner */}
      {lastBidMessage && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-primary to-yellow-500 text-background font-black py-3 px-6 rounded-2xl shadow-2xl flex items-center gap-3 animate-bounce">
          <Volume2 size={20} className="text-background animate-pulse" />
          <span>{lastBidMessage}</span>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Breadcrumbs */}
        <div className="mb-6">
          <Link
            href="/auctions"
            className="inline-flex items-center gap-1 text-[11px] font-black text-slate-400 hover:text-primary transition-colors flex-row"
          >
            <ArrowRight size={12} className="ml-1" />
            <span>العودة لحلبة المزادات الحية</span>
          </Link>
        </div>

        {/* Premium Luxury Title Header Section */}
        <div className="border-b border-white/5 pb-6 mb-8 text-right">
          <div className="flex flex-wrap items-center justify-between gap-4 flex-row-reverse">
            
            {/* Status & Trust Badges */}
            <div className="flex gap-2 flex-row-reverse items-center">
              {isEnded ? (
                <span className="bg-slate-900 border border-slate-700 text-slate-400 text-[10px] font-black py-1 px-3 rounded-lg flex items-center gap-1.5 backdrop-blur-sm">
                  <span>منتهي المزايدة 🏁</span>
                </span>
              ) : isUpcoming ? (
                <span className="bg-blue-900/40 border border-blue-500/30 text-blue-300 text-[10px] font-black py-1 px-3 rounded-lg flex items-center gap-1.5 backdrop-blur-sm animate-pulse">
                  <Calendar size={12} />
                  <span>يبدأ قريباً</span>
                </span>
              ) : (
                <span className="bg-red-500 text-white text-[10px] font-black py-1 px-3 rounded-lg flex items-center gap-1.5 shadow-[0_0_12px_rgba(239,68,68,0.5)] animate-pulse">
                  <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
                  <span>مزاد نشط حامي 🔴</span>
                </span>
              )}

              <span className="bg-[#121620]/60 border border-white/5 text-slate-300 text-[10px] font-black py-1 px-3 rounded-lg flex items-center gap-1.5 backdrop-blur-sm">
                <Users size={12} className="text-primary animate-pulse" />
                <span>{liveViewers} متواجد الآن</span>
              </span>
            </div>

            {/* Title & Quick Info */}
            <div className="space-y-1">
              <div className="flex items-center gap-3 flex-row-reverse justify-end">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white text-right">
                  {car.make} {car.model} {car.year}
                </h1>
                
                {/* Share Button */}
                <button
                  onClick={handleShare}
                  className="p-2 bg-white/5 hover:bg-primary/20 hover:text-primary border border-white/10 rounded-xl transition-all duration-300 group cursor-pointer shadow-lg flex items-center justify-center shrink-0 animate-fade-in"
                  title="مشاركة المزاد"
                >
                  <Share2 size={16} className="text-slate-400 group-hover:text-primary transition-colors" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 font-medium flex-row-reverse justify-end">
                <span className="flex items-center gap-1"><Gavel size={13} className="text-primary" /> سعر افتتاحي: ${car.startingPrice?.toLocaleString()}</span>
                <span className="w-1 h-1 rounded-full bg-slate-700" />
                <span className="flex items-center gap-1"><Gauge size={13} className="text-primary" /> {car.mileage?.toLocaleString()} كم</span>
                <span className="w-1 h-1 rounded-full bg-slate-700" />
                <span className="flex items-center gap-1"><MapPin size={13} className="text-primary" /> {car.location || "دمشق"}</span>
              </div>
            </div>

          </div>
        </div>

        {/* Main Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* RIGHT PANEL (Main Image, Notes, Specs, Q&A Feed) */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Gallery Showcase */}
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
                
                <div className="absolute bottom-4 right-4 bg-black/75 border border-white/10 backdrop-blur-md text-white text-[10px] font-black py-1.5 px-3 rounded-lg">
                  <span>صورة {activeImageIndex + 1} من {car.images?.length || 1}</span>
                </div>
              </div>

              {/* Thumbnails */}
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

            {/* Condition notes */}
            {car.notes && (
              <div className="bg-[#1A202C]/65 backdrop-blur-md border border-white/5 p-6 rounded-2xl space-y-3.5 text-right">
                <h3 className="text-white font-black text-sm border-r-2 border-primary pr-2.5">
                  تقرير وإقرار الحالة من المالك
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-300 font-medium whitespace-pre-line">
                  "{car.notes.trim()}"
                </p>
              </div>
            )}

            {/* Specs Grid */}
            <div className="bg-[#1A202C]/65 backdrop-blur-md border border-white/5 p-6 rounded-2xl space-y-5">
              <h3 className="text-white font-black text-sm border-r-2 border-primary pr-2.5 text-right mb-4">
                المواصفات وخيارات السيارة التفصيلية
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

            {/* Live Q&A Discussion Portal */}
            <div className="bg-[#1A202C]/65 backdrop-blur-md border border-white/5 p-6 rounded-2xl space-y-6">
              <h3 className="text-white font-black text-sm border-r-2 border-primary pr-2.5 text-right">
                ساحة الأسئلة والمناقشة الحية للمزاد
              </h3>

              {/* Add Question input */}
              <form onSubmit={handleAddQuestion} className="flex gap-2">
                <button
                  type="submit"
                  disabled={submittingQuestion || !newQuestion.trim()}
                  className="bg-primary hover:bg-primary/90 text-background font-black px-5 rounded-xl text-xs flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {submittingQuestion ? (
                    <div className="w-4 h-4 border-2 border-background border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Send size={14} className="ml-1" />
                      <span>طرح سؤال</span>
                    </>
                  )}
                </button>
                <input
                  type="text"
                  placeholder="اسأل مالك السيارة بخصوص حالة المحرك، الأوراق، أو الفحص..."
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  className="w-full bg-slate-900 border border-white/5 rounded-xl py-3 px-4 text-xs text-white placeholder-text-muted focus:outline-none focus:border-primary text-right"
                />
              </form>

              {/* Questions Feed */}
              <div className="space-y-4">
                {questions.length === 0 ? (
                  <p className="text-center text-xs text-text-muted py-6">لا توجد أسئلة أو نقاشات حول هذه السيارة بعد. كن أول من يسأل البائع!</p>
                ) : (
                  questions.map((q) => (
                    <div key={q.id} className="border border-white/5 bg-[#121620]/30 rounded-xl p-4 space-y-3.5 text-right">
                      {/* User question */}
                      <div className="flex items-start justify-between flex-row-reverse gap-3">
                        <div className="flex items-center gap-2 flex-row-reverse">
                          <div className="w-6 h-6 bg-slate-800 rounded-md flex items-center justify-center">
                            <User size={12} className="text-slate-400" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-white block">{q.user?.name || "مستعلم"}</span>
                            <span className="text-[9px] text-slate-500">{new Date(q.createdAt).toLocaleDateString("ar-SY")}</span>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed font-semibold pr-8">
                        {q.content}
                      </p>

                      {/* Reply Box from Seller */}
                      {q.reply ? (
                        <div className="bg-[#1A202C]/65 border border-white/5 rounded-lg p-3 mr-6 space-y-2 text-right">
                          <div className="flex items-center gap-2 flex-row-reverse">
                            <div className="w-5 h-5 bg-primary/10 border border-primary/20 rounded flex items-center justify-center">
                              <ShieldCheck size={12} className="text-primary" />
                            </div>
                            <span className="text-[10px] font-black text-primary">رد مالك السيارة (البائع)</span>
                          </div>
                          <p className="text-xs text-slate-300 font-medium leading-relaxed pr-7">
                            {q.reply}
                          </p>
                        </div>
                      ) : (
                        user && car.owner && user.id === car.owner.id && (
                          <div className="pt-2 mr-6">
                            {replyingToId === q.id ? (
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleAddReply(q.id)}
                                  disabled={submittingReply || !replyInput[q.id]?.trim()}
                                  className="bg-primary text-background font-black text-[10px] px-4 rounded-lg hover:bg-primary/95 disabled:opacity-50 cursor-pointer"
                                >
                                  إرسال
                                </button>
                                <input
                                  type="text"
                                  placeholder="اكتب ردك الواضح كمالك للسيارة..."
                                  value={replyInput[q.id] || ""}
                                  onChange={(e) => setReplyInput({ ...replyInput, [q.id]: e.target.value })}
                                  className="w-full bg-slate-900 border border-white/5 rounded-lg py-2 px-3 text-xs text-white placeholder-text-muted focus:outline-none focus:border-primary text-right"
                                />
                              </div>
                            ) : (
                              <button
                                onClick={() => setReplyingToId(q.id)}
                                className="text-[10px] text-primary font-black hover:underline flex items-center gap-1 flex-row-reverse"
                              >
                                <CornerDownLeft size={10} />
                                <span>إضافة رد بصفك المالك</span>
                              </button>
                            )}
                          </div>
                        )
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

          {/* LEFT PANEL (Countdown, Live Bid Controller, Bids Log) */}
          <div className="lg:col-span-1 space-y-6 lg:sticky lg:top-24">
            
            {/* Real-time Bidding & Timer Card */}
            <div className="bg-[#1A202C]/75 backdrop-blur-md border border-white/6 p-5 rounded-2xl space-y-5 shadow-sm text-right">
              
              {/* Active Timer Header */}
              <div className="bg-[#121620]/80 border border-white/5 rounded-2xl p-4 text-center space-y-2">
                <span className="text-[10px] font-black text-slate-400 block">
                  {isEnded ? "المزاد مكتمل" : isUpcoming ? "يبدأ هذا المزاد بعد:" : "الوقت المتبقي لانتهاء المزايدة:"}
                </span>

                {isUpcoming ? (
                  <span className="text-xs font-bold text-blue-400 block animate-pulse">
                    {upcomingTimeLeft || "جاري التحديث..."}
                  </span>
                ) : isEnded ? (
                  <span className="text-sm font-black text-red-500 block">
                    انتهى وقت المزايدة الرسمي 🏁
                  </span>
                ) : (
                  <div className="flex items-center justify-center gap-3 font-mono text-xl tracking-wider text-white" dir="ltr">
                    <div className="flex flex-col items-center">
                      <span className="font-black text-red-500 bg-red-950/30 px-2 py-1 rounded-lg min-w-[34px]">{timeLeft.seconds}</span>
                      <span className="text-[8px] text-slate-500 mt-1">ثواني</span>
                    </div>
                    <span className="text-red-500 font-bold">:</span>
                    <div className="flex flex-col items-center">
                      <span className="font-black text-red-400 bg-red-950/20 px-2 py-1 rounded-lg min-w-[34px]">{timeLeft.minutes}</span>
                      <span className="text-[8px] text-slate-500 mt-1">دقائق</span>
                    </div>
                    <span className="text-slate-600 font-bold">:</span>
                    <div className="flex flex-col items-center">
                      <span className="font-black text-slate-200 bg-slate-800/40 px-2 py-1 rounded-lg min-w-[34px]">{timeLeft.hours}</span>
                      <span className="text-[8px] text-slate-500 mt-1">ساعات</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Current Bid info */}
              <div className="space-y-1 text-center py-2 bg-[#121620]/30 border border-white/5 rounded-2xl">
                <span className="text-[10px] text-slate-400 font-bold block">
                  {isEnded ? "سعر الترسية النهائي" : "أعلى عرض سعر حالي"}
                </span>
                <div className="flex items-baseline justify-center gap-1.5 flex-row">
                  <span className="text-3xl font-black text-primary drop-shadow-[0_0_12px_rgba(234,179,8,0.25)] animate-pulse">
                    ${currentBid.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-slate-500 font-bold">دولار</span>
                </div>
              </div>

              {/* Bid controller (only if active) */}
              {!isEnded && !isUpcoming && (
                <div className="space-y-4 pt-2">
                  {/* Custom Bid Submission Form */}
                  <form onSubmit={handleCustomBidSubmit} className="space-y-2">
                    <label className="block text-[10px] text-slate-400 font-black mb-1">تقديم عرض سعر مخصص للسيارة</label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="أدخل مبلغ العرض الخاص بك..."
                        value={customBid}
                        onChange={(e) => setCustomBid(e.target.value)}
                        className="w-full h-11 bg-slate-900 border border-white/5 rounded-xl pl-4 pr-10 text-xs text-white placeholder-text-muted focus:outline-none focus:border-primary text-right font-mono"
                      />
                      <Gavel size={14} className="absolute top-3.5 right-3 text-slate-500" />
                      <span className="absolute top-3.5 left-4 text-xs font-black text-primary font-mono">$</span>
                    </div>
                    
                    <button
                      type="submit"
                      disabled={!customBid.trim()}
                      className="w-full h-11 flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-yellow-500 hover:from-primary-hover hover:to-primary text-background font-black text-xs rounded-xl shadow-[0_4px_16px_rgba(234,179,8,0.12)] cursor-pointer transition-all disabled:opacity-50"
                    >
                      <Gavel size={15} />
                      <span>إرسال عرض السعر</span>
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Live Bids History Log Feed */}
            <div className="bg-[#1A202C]/65 border border-white/5 p-5 rounded-2xl space-y-4 text-right">
              <h4 className="text-slate-400 font-black text-[10px] border-r-2 border-primary pr-2">
                سجل عروض الأسعار والطلبات الجارية
              </h4>
              
              <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                {bids.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-6">لا توجد عروض أسعار على هذه السيارة بعد.</p>
                ) : (
                  bids.map((b, idx) => (
                    <div 
                      key={b.id} 
                      className={`flex justify-between items-center py-2 px-3 rounded-xl border flex-row-reverse text-xs ${
                        idx === 0 
                          ? "bg-primary/5 border-primary/20 font-black" 
                          : "bg-slate-900/50 border-white/5 text-slate-400"
                      }`}
                    >
                      <div className="flex items-center gap-2 flex-row-reverse min-w-0">
                        {idx === 0 ? (
                          <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping shrink-0" />
                        ) : (
                          <span className="w-1 h-1 bg-slate-600 rounded-full shrink-0" />
                        )}
                        <span 
                          className="font-bold text-white truncate max-w-[90px] cursor-pointer hover:text-primary transition-colors underline-offset-2 hover:underline"
                          onClick={() => b.user && setSelectedBidder(b.user)}
                          title="انقر لعرض ملف مقدم العرض"
                        >
                          {b.user?.name || "مقدم عرض"}
                        </span>
                        {idx === 0 && (
                          <span className="bg-primary/10 text-primary text-[8px] font-black py-0.5 px-1.5 rounded shrink-0">الأعلى</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-white">${b.amount.toLocaleString()}</span>
                        <span className="text-[8px] text-slate-500 font-semibold">{new Date(b.timestamp).toLocaleTimeString("ar-SY", { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Owner/Seller details */}
            {car.owner && (
              <div className="bg-[#1A202C]/65 border border-white/5 p-5 rounded-2xl space-y-3 text-right">
                <h4 className="text-slate-400 font-black text-[10px] border-r-2 border-primary pr-2">
                  معلومات مالك السيارة
                </h4>
                
                <div className="flex items-center gap-3 bg-[#121620]/45 border border-white/5 p-3 rounded-xl flex-row-reverse">
                  <div className="w-9 h-9 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center shrink-0">
                    <User size={18} className="text-primary" />
                  </div>
                  <div className="flex flex-col text-right flex-1 min-w-0">
                    <span className="text-xs font-black text-white leading-tight truncate">
                      {car.owner.name}
                    </span>
                    <span className="text-[9px] font-bold text-slate-400 mt-1">
                      {car.owner.isShowroom ? "صالة معرض معتمدة 🛡️" : "عضو بائع موثق"}
                    </span>
                  </div>
                </div>
              </div>
            )}

          </div>

        </div>
      </main>

      {/* ── Bidding Confirmation Modal ── */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-card-bg border border-primary/25 rounded-2xl p-6 max-w-sm w-full text-center space-y-5 shadow-2xl animate-scale-up">
            <div className="w-14 h-14 bg-primary/10 border border-primary/20 rounded-full flex items-center justify-center mx-auto">
              <Gavel size={26} className="text-primary animate-pulse" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-black text-white">تأكيد تقديم عرض السعر ⚠️</h3>
              <p className="text-[11px] text-slate-400 leading-relaxed font-semibold">
                أنت على وشك تقديم عرض سعر رسمي بمبلغ: <span className="text-primary font-black">${pendingBidAmount.toLocaleString()}</span> على سيارة {car.make} {car.model}.
              </p>
              <p className="text-[9px] text-red-400 leading-relaxed font-black">
                تنبيه: لا يمكن التراجع عن عرض السعر بعد تقديمه بنجاح وهو ملزم قانونياً ومالياً حسب شروط الاستخدام.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={confirmPlaceBid}
                className="w-full h-10 flex items-center justify-center bg-primary text-background font-black text-xs rounded-xl cursor-pointer"
              >
                تأكيد وإرسال العرض
              </button>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="w-full h-10 flex items-center justify-center bg-transparent border border-white/10 hover:bg-slate-800 text-slate-300 font-bold text-xs rounded-xl cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Generic Alert Modal ── */}
      {alertMessage && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-card-bg border border-white/5 rounded-2xl p-6 max-w-sm w-full text-center space-y-5 shadow-2xl">
            <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto">
              <Info size={22} className="text-primary" />
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-black text-white">{alertMessage.title}</h3>
              <p className="text-[11px] text-slate-400 leading-relaxed font-semibold">{alertMessage.body}</p>
            </div>
            <button
              onClick={() => setAlertMessage(null)}
              className="w-full h-10 bg-primary text-background font-black text-xs rounded-xl cursor-pointer"
            >
              حسناً
            </button>
          </div>
        </div>
      )}

      {/* ── Guest Auth Alert Modal ── */}
      {showAuthAlert && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-card-bg border border-primary/25 rounded-2xl p-6 max-w-sm w-full text-center space-y-5 shadow-2xl">
            <div className="w-14 h-14 bg-primary/10 border border-primary/20 rounded-full flex items-center justify-center mx-auto">
              <Sparkles size={26} className="text-primary animate-pulse" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-black text-white">تسجيل الدخول مطلوب 🔑</h3>
              <p className="text-[11px] text-slate-400 leading-relaxed font-semibold">
                عذراً، يجب عليك تسجيل الدخول أولاً لتتمكن من المشاركة وتقديم المزايدات الحية أو طرح الأسئلة على البائع.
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

      {/* ── Share Modal ── */}
      {showShareModal && (
        <div 
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in"
          onClick={() => setShowShareModal(false)}
        >
          <div 
            className="bg-[#0F1319] border border-white/10 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-5 animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between flex-row-reverse">
              <button
                onClick={() => setShowShareModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
              >
                <X size={16} />
              </button>
              <h3 className="text-sm font-black text-white">مشاركة هذا المزاد 🔗</h3>
            </div>

            {/* Car Mini Info */}
            <div className="flex items-center gap-4 flex-row-reverse bg-white/3 border border-white/5 rounded-xl p-3">
              <div className="w-12 h-12 bg-slate-950 rounded-lg overflow-hidden shrink-0">
                <img 
                  src={car.images && car.images[0] ? (car.images[0].startsWith("http") ? car.images[0] : `${API_URL}${car.images[0]}`) : DEFAULT_CAR_IMG} 
                  alt={car.make} 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex flex-col text-right flex-1 min-w-0">
                <span className="text-xs font-black text-white leading-tight truncate">
                  {car.make} {car.model} {car.year}
                </span>
                <span className="text-[10px] text-primary font-bold mt-1">
                  السعر الحالي: ${currentBid.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Direct Social Links */}
            <div className="grid grid-cols-4 gap-2.5">
              {/* WhatsApp */}
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                  `شاهد تفاصيل مزاد سيارة ${car.make} ${car.model} على سوم. السعر الحالي: $${currentBid.toLocaleString()}!\n${typeof window !== "undefined" ? window.location.href : ""}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 text-green-400 transition-all duration-300 text-center"
              >
                <span className="text-[10px] font-bold">واتساب</span>
              </a>

              {/* Telegram */}
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(
                  typeof window !== "undefined" ? window.location.href : ""
                )}&text=${encodeURIComponent(
                  `شاهد تفاصيل مزاد سيارة ${car.make} ${car.model} على سوم. السعر الحالي: $${currentBid.toLocaleString()}!`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-400 transition-all duration-300 text-center"
              >
                <span className="text-[10px] font-bold">تليجرام</span>
              </a>

              {/* Twitter / X */}
              <a
                href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(
                  typeof window !== "undefined" ? window.location.href : ""
                )}&text=${encodeURIComponent(
                  `شاهد تفاصيل مزاد سيارة ${car.make} ${car.model} على سوم. السعر الحالي: $${currentBid.toLocaleString()}!`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/5 text-slate-200 transition-all duration-300 text-center"
              >
                <span className="text-[10px] font-bold">تويتر</span>
              </a>

              {/* Facebook */}
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                  typeof window !== "undefined" ? window.location.href : ""
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-blue-600/10 hover:bg-blue-600/20 border border-blue-600/20 text-blue-500 transition-all duration-300 text-center"
              >
                <span className="text-[10px] font-bold">فيسبوك</span>
              </a>
            </div>

            {/* Copy Link Input Bar */}
            <div className="space-y-1.5">
              <span className="text-[10px] text-slate-400 font-bold block text-right">رابط المزاد المباشر:</span>
              <div className="flex gap-2 items-center bg-slate-950/80 border border-white/5 rounded-xl p-1.5 flex-row-reverse">
                <button
                  onClick={handleCopyLink}
                  className={`px-3 py-1.5 rounded-lg font-black text-[10px] transition-all duration-300 shrink-0 cursor-pointer ${
                    copied 
                      ? "bg-green-500 text-white" 
                      : "bg-primary text-background hover:bg-primary/95"
                  }`}
                >
                  {copied ? "تم النسخ!" : "نسخ الرابط"}
                </button>
                <input
                  type="text"
                  readOnly
                  value={typeof window !== "undefined" ? window.location.href : ""}
                  className="bg-transparent border-0 text-slate-300 text-[10px] w-full text-left font-mono focus:ring-0 focus:outline-none select-all px-1.5"
                />
              </div>
            </div>

            {/* Footer Close */}
            <button
              onClick={() => setShowShareModal(false)}
              className="w-full h-9 flex items-center justify-center bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white font-bold text-xs rounded-xl transition-all cursor-pointer border border-white/5"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}

      {/* ── Bidder Contact Popup Modal ── */}
      {selectedBidder && (
        <div 
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in"
          onClick={() => setSelectedBidder(null)}
        >
          <div 
            className="bg-[#0F1319] border border-white/10 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-5 animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => setSelectedBidder(null)}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
              >
                <X size={16} />
              </button>
              <h3 className="text-sm font-black text-white">ملف مقدم العرض</h3>
            </div>

            {/* Bidder Info Card */}
            <div className="flex items-center gap-4 flex-row-reverse bg-white/3 border border-white/5 rounded-xl p-4">
              <div className="w-14 h-14 bg-primary/10 border-2 border-primary/30 rounded-xl flex items-center justify-center shrink-0">
                <User size={26} className="text-primary" />
              </div>
              <div className="flex flex-col text-right flex-1 min-w-0">
                <span className="text-base font-black text-white leading-tight truncate">
                  {selectedBidder.name}
                </span>
                <span className="text-[10px] text-slate-400 font-bold mt-1">
                  مشترك في المزاد
                </span>
                {selectedBidder.phone && (
                  <span className="text-[10px] text-primary font-bold mt-1 dir-ltr text-left">
                    {selectedBidder.phone}
                  </span>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2.5">
              {!user ? (
                /* Not logged in */
                <button
                  onClick={() => { setSelectedBidder(null); router.push("/login"); }}
                  className="w-full h-11 flex items-center justify-center gap-2.5 bg-primary hover:bg-primary-hover text-background font-black text-sm rounded-xl transition-all cursor-pointer"
                >
                  <MessageSquare size={17} />
                  <span>سجّل الدخول للتواصل</span>
                </button>
              ) : user.id !== selectedBidder.id ? (
                <>
                  <button
                    onClick={() => {
                      setSelectedBidder(null);
                      router.push(`/chat?recipientId=${selectedBidder.id}`);
                    }}
                    className="w-full h-11 flex items-center justify-center gap-2.5 bg-primary hover:bg-primary-hover text-background font-black text-sm rounded-xl transition-all cursor-pointer shadow-[0_4px_14px_rgba(234,179,8,0.2)]"
                  >
                    <MessageSquare size={17} />
                    <span>راسله في الخاص</span>
                  </button>
                  {selectedBidder.phone && (
                    <a
                      href={`tel:${selectedBidder.phone}`}
                      className="w-full h-11 flex items-center justify-center gap-2.5 bg-slate-800 hover:bg-slate-700 border border-white/10 text-white font-bold text-sm rounded-xl transition-all cursor-pointer"
                    >
                      <Phone size={16} />
                      <span>اتصل به</span>
                    </a>
                  )}
                </>
              ) : (
                <div className="text-center py-2">
                  <p className="text-xs text-slate-500 font-bold">هذا حسابك</p>
                </div>
              )}
              <button
                onClick={() => setSelectedBidder(null)}
                className="w-full h-9 flex items-center justify-center bg-transparent border border-white/10 hover:bg-slate-800 text-slate-400 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
