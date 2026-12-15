"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import { PlusCircle, Upload, ShieldCheck, ChevronDown, CheckCircle, Trash2, HelpCircle } from "lucide-react";

const GOVERNORATES = [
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

const COLORS = ["أبيض", "أسود", "فضي", "رمادي", "أحمر", "أزرق", "كحلي", "بني", "ذهبي", "أخضر", "أصفر", "برونزي"];
const ENGINES = ["1.2", "1.4", "1.6", "1.8", "2.0", "2.4", "2.5", "3.0", "3.5", "4.0", "4.8", "5.7", "6.2", "أخرى"];
const USAGES = [
  { id: "اقتصادية", name: "اقتصادية", desc: "موفرة للوقود" },
  { id: "عائلية", name: "عائلية", desc: "واسعة وعائلية" },
  { id: "فاخرة", name: "فاخرة", desc: "مظهر وأداء فخم" },
  { id: "رياضية", name: "رياضية", desc: "أداء وسرعة رياضية" },
  { id: "عملية", name: "عملية", desc: "اعتمادية للمهام الشاقة" },
];

const API_URL = "http://localhost:3000";

export default function AddCarPage() {
  const router = useRouter();
  const { user, token, loading: authLoading } = useAuth();

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  // Form State
  const [make, setMake] = useState<string>("");
  const [model, setModel] = useState<string>("");
  const [year, setYear] = useState<string>("");
  const [mileage, setMileage] = useState<string>("");
  const [vin, setVin] = useState<string>("");
  const [transmission, setTransmission] = useState<string>("auto");
  const [notes, setNotes] = useState<string>("");
  const [startingPrice, setStartingPrice] = useState<string>("");

  // Specification States
  const [usageType, setUsageType] = useState<string>("اقتصادية");
  const [location, setLocation] = useState<string>("دمشق");
  const [seatsType, setSeatsType] = useState<string>("عادي");
  const [sunroof, setSunroof] = useState<string>("بدون فتحة");
  const [mirrors, setMirrors] = useState<string>("عادي");
  const [color, setColor] = useState<string>("أبيض");
  const [trunkType, setTrunkType] = useState<string>("عادي");
  const [engineSize, setEngineSize] = useState<string>("1.6");
  const [driveModes, setDriveModes] = useState<string>("عادي");
  const [tiresCondition, setTiresCondition] = useState<string>("");

  // File Upload State
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [success, setSuccess] = useState<boolean>(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      const totalSelected = selectedFiles.length + filesArray.length;

      if (totalSelected > 6) {
        alert("لا يمكن إضافة أكثر من 6 صور للسيارة.");
        return;
      }

      setSelectedFiles((prev) => [...prev, ...filesArray]);

      // Generate local previews
      const newPreviews = filesArray.map((file) => URL.createObjectURL(file));
      setPreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!make || !model || !year || !mileage || !startingPrice) {
      alert("يرجى ملء جميع الحقول المطلوبة للمتابعة.");
      return;
    }

    const yearNum = parseInt(year);
    if (isNaN(yearNum) || yearNum < 1900 || yearNum > new Date().getFullYear() + 1) {
      alert("يرجى إدخال سنة صنع صحيحة.");
      return;
    }

    const priceNum = parseFloat(startingPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      alert("يرجى إدخال سعر بيع صحيح.");
      return;
    }

    setLoading(true);
    try {
      let uploadedImageUrls: string[] = [];

      // 1. Upload images if any selected
      if (selectedFiles.length > 0) {
        const formData = new FormData();
        selectedFiles.forEach((file) => {
          formData.append("files", file);
        });

        const uploadRes = await axios.post(`${API_URL}/uploads`, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${token}`,
          },
        });

        // Backend returns `{ urls: string[] }`
        uploadedImageUrls = uploadRes.data.urls.map((url: string) => `${API_URL}${url}`);
      }

      // 2. Submit car creation to backend direct-sale endpoint
      await axios.post(
        `${API_URL}/cars`,
        {
          make: make.trim(),
          model: model.trim(),
          year: yearNum,
          mileage: parseInt(mileage.replace(/,/g, "")),
          vin: vin.trim() || undefined,
          transmission,
          notes: notes.trim() || undefined,
          startingPrice: priceNum,
          images: uploadedImageUrls,
          isAuction: false, // Certified Direct Sale!
          seatsType,
          sunroof,
          tiresCondition: tiresCondition.trim() || undefined,
          mirrors,
          color,
          trunkType,
          engineSize,
          driveModes,
          usageType,
          location,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setSuccess(true);
      setTimeout(() => {
        router.push("/");
      }, 2500);
    } catch (err: any) {
      console.error("Car Creation Error:", err);
      const msg = err.response?.data?.message || "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.";
      alert(Array.isArray(msg) ? msg.join("\n") : msg);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-white justify-center items-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-white">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center gap-3 mb-8 flex-row-reverse border-b border-border-color pb-4">
          <div className="p-3 bg-primary/10 rounded-2xl border border-primary/20">
            <PlusCircle size={28} className="text-primary" />
          </div>
          <div className="text-right">
            <h1 className="text-2xl font-black">إضافة سيارة جديدة للبيع المباشر</h1>
            <p className="text-xs text-text-gray mt-1">
              املأ استمارة البيانات لإتاحة سيارتك فوراً لآلاف الزوار والمعارض في سوريا
            </p>
          </div>
        </div>

        {success ? (
          <div className="bg-card-bg border border-primary/20 p-12 rounded-3xl text-center space-y-6 animate-scale-up shadow-2xl">
            <div className="w-20 h-20 bg-primary/10 border border-primary/20 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle size={48} className="text-primary" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-white">تمت إضافة سيارتك بنجاح! 🎉</h2>
              <p className="text-sm text-text-gray max-w-md mx-auto">
                تم تسجيل سيارتك وسيتم تفعيلها فوراً للبيع المباشر في المنصة. سيتم توجيهك الآن إلى الصفحة الرئيسية لتشاهد إعلانك.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-8 text-right">
            {/* 1. Images Upload Section */}
            <div className="bg-card-bg border border-border-color p-8 rounded-3xl space-y-6">
              <h3 className="text-lg font-bold text-white border-r-2 border-primary pr-3">صور السيارة</h3>

              {/* Upload Dropzone */}
              <div className="relative border-2 border-dashed border-border-color rounded-2xl p-8 text-center hover:border-slate-500 transition-colors flex flex-col items-center justify-center bg-background/50">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="w-12 h-12 bg-primary/10 border border-primary/20 rounded-full flex items-center justify-center text-primary mb-4">
                  <Upload size={22} />
                </div>
                <p className="text-sm font-bold text-white mb-1">اضغط أو اسحب الصور هنا لرفعها</p>
                <p className="text-xs text-text-gray">لا يمكن إضافة أكثر من 6 صور (أمام، خلف، جوانب، داخلية)</p>
              </div>

              {/* Upload Previews */}
              {previews.length > 0 && (
                <div className="flex flex-wrap gap-4 justify-start flex-row-reverse">
                  {previews.map((preview, index) => (
                    <div key={index} className="relative w-24 h-24 rounded-xl overflow-hidden border border-border-color group">
                      <img src={preview} alt="معاينة الصورة" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeSelectedFile(index)}
                        className="absolute inset-0 bg-red-600/70 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity duration-200 cursor-pointer"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Basic Details Section */}
            <div className="bg-card-bg border border-border-color p-8 rounded-3xl space-y-6">
              <h3 className="text-lg font-bold text-white border-r-2 border-primary pr-3">المعلومات الأساسية</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">الشركة المصنعة *</label>
                  <input
                    type="text"
                    placeholder="مثال: تويوتا، مرسيدس..."
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    className="w-full bg-background border border-border-color rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-primary text-right"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">الموديل الفئة *</label>
                  <input
                    type="text"
                    placeholder="مثال: كامري، كورولا..."
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full bg-background border border-border-color rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-primary text-right"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">سنة الصنع *</label>
                  <input
                    type="number"
                    placeholder="مثال: 2024"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full bg-background border border-border-color rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-primary text-right"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">الممشى الفعلي (كم) *</label>
                  <input
                    type="number"
                    placeholder="مثال: 45000"
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    className="w-full bg-background border border-border-color rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-primary text-right"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">مكان تواجد السيارة (المحافظة) *</label>
                  <div className="relative">
                    <select
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full bg-background border border-border-color rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-primary appearance-none cursor-pointer text-right pr-4"
                    >
                      {GOVERNORATES.map((gov) => (
                        <option key={gov} value={gov} className="bg-card-bg">
                          {gov}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="absolute top-3.5 left-4 text-text-gray pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">سعر البيع المطلوب ($) *</label>
                  <input
                    type="number"
                    placeholder="مثال: 22000"
                    value={startingPrice}
                    onChange={(e) => setStartingPrice(e.target.value)}
                    className="w-full bg-background border border-border-color rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-primary text-right"
                    required
                  />
                </div>
              </div>

              {/* Usage Grid pills selection */}
              <div>
                <label className="block text-xs font-bold text-text-gray mb-3">غرض استخدام السيارة والاحتياج الرئيسي *</label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {USAGES.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setUsageType(u.id)}
                      className={`py-3 px-4 border rounded-xl text-right flex flex-col transition-all cursor-pointer ${
                        usageType === u.id
                          ? "bg-primary/10 border-primary text-primary"
                          : "bg-background border-border-color text-text-gray hover:border-slate-500"
                      }`}
                    >
                      <span className="text-sm font-bold">{u.name}</span>
                      <span className="text-[10px] text-text-muted mt-1 leading-tight">{u.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 3. Specifications Section */}
            <div className="bg-card-bg border border-border-color p-8 rounded-3xl space-y-6">
              <h3 className="text-lg font-bold text-white border-r-2 border-primary pr-3">المواصفات الفنية</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">رقم الهيكل (VIN) (اختياري)</label>
                  <input
                    type="text"
                    maxLength={17}
                    placeholder="أدخل 17 حرف ورقم للهيكل"
                    value={vin}
                    onChange={(e) => setVin(e.target.value.toUpperCase())}
                    className="w-full bg-background border border-border-color rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-primary text-right placeholder-text-muted"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">ناقل الحركة</label>
                  <div className="grid grid-cols-2 gap-2 bg-background p-1.5 rounded-xl border border-border-color">
                    <button
                      type="button"
                      onClick={() => setTransmission("auto")}
                      className={`py-2 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                        transmission === "auto" ? "bg-primary text-background" : "text-text-gray hover:text-white"
                      }`}
                    >
                      أوتوماتيك
                    </button>
                    <button
                      type="button"
                      onClick={() => setTransmission("manual")}
                      className={`py-2 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                        transmission === "manual" ? "bg-primary text-background" : "text-text-gray hover:text-white"
                      }`}
                    >
                      عادي
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">اللون الخارجي</label>
                  <div className="relative">
                    <select
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="w-full bg-background border border-border-color rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-primary appearance-none cursor-pointer text-right"
                    >
                      {COLORS.map((c) => (
                        <option key={c} value={c} className="bg-card-bg">
                          {c}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="absolute top-3.5 left-4 text-text-gray pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">سعة المحرك (لتر)</label>
                  <div className="relative">
                    <select
                      value={engineSize}
                      onChange={(e) => setEngineSize(e.target.value)}
                      className="w-full bg-background border border-border-color rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-primary appearance-none cursor-pointer text-right"
                    >
                      {ENGINES.map((e) => (
                        <option key={e} value={e} className="bg-card-bg">
                          {e}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="absolute top-3.5 left-4 text-text-gray pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">نوع المقاعد</label>
                  <div className="grid grid-cols-2 gap-2 bg-background p-1.5 rounded-xl border border-border-color">
                    {["عادي", "كهرباء"].map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setSeatsType(item)}
                        className={`py-2 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                          seatsType === item ? "bg-primary text-background" : "text-text-gray hover:text-white"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">فتحة السقف / البانوراما</label>
                  <div className="grid grid-cols-3 gap-2 bg-background p-1.5 rounded-xl border border-border-color">
                    {["بدون فتحة", "فتحة سقف", "بانوراما"].map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setSunroof(item)}
                        className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          sunroof === item ? "bg-primary text-background" : "text-text-gray hover:text-white"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">المرايا الجانبية</label>
                  <div className="grid grid-cols-3 gap-2 bg-background p-1.5 rounded-xl border border-border-color">
                    {["عادي", "كهرباء", "طوي كهربائي"].map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setMirrors(item)}
                        className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          mirrors === item ? "bg-primary text-background" : "text-text-gray hover:text-white"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">الصندوق الخلفي</label>
                  <div className="grid grid-cols-2 gap-2 bg-background p-1.5 rounded-xl border border-border-color">
                    {["عادي", "كهرباء"].map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setTrunkType(item)}
                        className={`py-2 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                          trunkType === item ? "bg-primary text-background" : "text-text-gray hover:text-white"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">حالة الإطارات (نسبة %)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    placeholder="مثال: 85"
                    value={tiresCondition}
                    onChange={(e) => setTiresCondition(e.target.value)}
                    className="w-full bg-background border border-border-color rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-primary text-right"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-gray mb-2">وضعيات القيادة</label>
                  <div className="grid grid-cols-3 gap-2 bg-background p-1.5 rounded-xl border border-border-color">
                    {["عادي", "رياضي / اقتصادي", "وضعيات متعددة"].map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setDriveModes(item)}
                        className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          driveModes === item ? "bg-primary text-background" : "text-text-gray hover:text-white"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-text-gray mb-2">ملاحظات البائع عن حالة السيارة (اختياري)</label>
                <textarea
                  placeholder="هل يوجد حوادث سابقة؟ هل السيارة تحتاج لأي صيانة؟"
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-background border border-border-color rounded-2xl p-4 text-sm text-white focus:outline-none focus:border-primary text-right placeholder-text-muted resize-none"
                />
              </div>
            </div>

            {/* Note and Submit Actions */}
            <div className="bg-primary/10 border border-primary/20 p-5 rounded-2xl flex gap-3 flex-row-reverse text-right items-center">
              <ShieldCheck className="text-primary shrink-0 animate-pulse" size={24} />
              <p className="text-xs text-text-gray font-semibold leading-relaxed">
                سيقوم فريق مراجعة ومطابقة الجودة بمنصة "سووم" بتدقيق تفاصيل الإعلان والتأكد من وضوح ومصداقية الصور المعروضة وتفعيل العرض فوراً.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-background font-black py-4 px-6 rounded-2xl transition-all duration-300 transform hover:scale-[1.01] shadow-lg cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <div className="w-6 h-6 border-2 border-background border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <PlusCircle size={20} />
                  <span>طرح السيارة للبيع المباشر المعتمد</span>
                </>
              )}
            </button>
          </form>
        )}
      </main>

      <Footer />
    </div>
  );
}
