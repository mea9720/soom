"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  User, ShieldAlert, Gavel, Tag, Wallet, Settings, HelpCircle,
  RefreshCw, CheckCircle, XCircle, Trash2, Camera, Phone,
  ArrowUpDown, Percent, Lock, Unlock, Calendar, MapPin, Fuel,
  SlidersHorizontal, ShieldCheck, ChevronDown, ChevronUp, AlertCircle, PlusCircle, MessageSquare, Heart
} from "lucide-react";

const API_URL = "http://localhost:3000";
const GOVERNORATES = ["دمشق", "ريف دمشق", "حلب", "حمص", "حماة", "اللاذقية", "طرطوس", "السويداء", "درعا", "القنيطرة", "دير الزور", "الرقة", "الحسكة", "إدلب"];
const PAYMENT_METHODS = ["كاش شام (Sham Cash)", "الهرم (Al-Haram)", "الفؤاد (Al-Fouad)", "سيريتل كاش (Syriatel Cash)", "إم تي إن كاش (MTN Cash)"];

interface Car {
  id: string;
  make: string;
  model: string;
  year: number;
  startingPrice: number;
  currentBid?: number;
  bidCount?: number;
  status: string;
  isAuction: boolean;
  location?: string;
  images: string[];
  owner?: { id: string; name: string; phone: string };
  createdAt: string;
}

interface Transaction {
  id: string;
  amount: number;
  type: string;
  status: string;
  transactionId?: string;
  paymentMethod?: string;
  receiptImage?: string;
  createdAt: string;
}

export default function ProfileDashboardPage() {
  const { user, token, logout, loading: authLoading } = useAuth();
  const router = useRouter();

  // Active Tab state
  const [activeTab, setActiveTab] = useState<string>("cars");

  // General Loading & Notification States
  const [loading, setLoading] = useState<boolean>(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // --- TAB STATES ---
  // 1. My Cars
  const [myCars, setMyCars] = useState<Car[]>([]);
  // 2. My Auctions
  const [activeBids, setActiveBids] = useState<any[]>([]);
  const [completedBids, setCompletedBids] = useState<any[]>([]);
  // 3. Wallet
  const [balance, setBalance] = useState<number>(0);
  const [bidInsurance, setBidInsurance] = useState<number>(0);
  const [isFreeMode, setIsFreeMode] = useState<boolean>(false);
  const [minInsurance, setMinInsurance] = useState<number>(50);
  const [txHistory, setTxHistory] = useState<Transaction[]>([]);
  const [depositAmount, setDepositAmount] = useState<string>("");
  const [depositTxId, setDepositTxId] = useState<string>("");
  const [depositMethod, setDepositMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [depositReceipt, setDepositReceipt] = useState<File | null>(null);
  const [depositReceiptPreview, setDepositReceiptPreview] = useState<string | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState<string>("");
  const [withdrawMethod, setWithdrawMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [withdrawAccount, setWithdrawAccount] = useState<string>("");
  // 4. Account Settings
  const [settingsName, setSettingsName] = useState<string>("");
  const [settingsAvatar, setSettingsAvatar] = useState<File | null>(null);
  const [settingsAvatarPreview, setSettingsAvatarPreview] = useState<string | null>(null);
  const [settingsCover, setSettingsCover] = useState<File | null>(null);
  const [settingsCoverPreview, setSettingsCoverPreview] = useState<string | null>(null);
  // 5. Help & Support
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [ticketSubject, setTicketSubject] = useState<string>("");
  const [ticketMessage, setTicketMessage] = useState<string>("");
  const [ticketSuccess, setTicketSuccess] = useState<boolean>(false);
  // 6. Admin Panel States
  const [adminStats, setAdminStats] = useState<any>(null);
  const [adminPendingCars, setAdminPendingCars] = useState<Car[]>([]);
  const [adminDeposits, setAdminDeposits] = useState<any[]>([]);
  const [adminWithdrawals, setAdminWithdrawals] = useState<any[]>([]);
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [showApproveModal, setShowApproveModal] = useState<string | null>(null);
  const [approveStartTime, setApproveStartTime] = useState<string>("");
  const [approveEndTime, setApproveEndTime] = useState<string>("");
  // Admin Manual adjustments form
  const [manualPhone, setManualPhone] = useState<string>("");
  const [manualBalanceAmount, setManualBalanceAmount] = useState<string>("");
  const [manualInsuranceAmount, setManualInsuranceAmount] = useState<string>("");
  const [adminMinInsuranceInput, setAdminMinInsuranceInput] = useState<string>("");

  // 7. Favorites state
  const [favoriteCars, setFavoriteCars] = useState<any[]>([]);

  // Redirect if guest/unauthenticated
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  // Alert dismisser timer
  useEffect(() => {
    if (actionSuccess || actionError) {
      const timer = setTimeout(() => {
        setActionSuccess(null);
        setActionError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [actionSuccess, actionError]);

  // Load User Data based on Active Tab
  const loadTabData = useCallback(async () => {
    if (!token) return;
    const config = {
      headers: {
        Authorization: `Bearer ${token}`
      }
    };
    setLoading(true);
    try {
      if (activeTab === "cars") {
        const res = await axios.get(`${API_URL}/cars/my-cars`, config);
        setMyCars(res.data);
      } else if (activeTab === "auctions") {
        const activeRes = await axios.get(`${API_URL}/bids/my-active`, config);
        setActiveBids(activeRes.data);
        const completedRes = await axios.get(`${API_URL}/bids/my-completed`, config);
        setCompletedBids(completedRes.data);
      } else if (activeTab === "wallet") {
        const balanceRes = await axios.get(`${API_URL}/wallet/balance`, config);
        setBalance(balanceRes.data.balance);
        setBidInsurance(balanceRes.data.bidInsurance);
        setIsFreeMode(balanceRes.data.isFreeMode);
        setMinInsurance(balanceRes.data.minInsurance);

        const historyRes = await axios.get(`${API_URL}/wallet/history`, config);
        setTxHistory(historyRes.data);
      } else if (activeTab === "settings") {
        if (user) {
          setSettingsName(user.name);
        }
      } else if (activeTab === "admin" && user?.isAdmin) {
        // Fetch Admin General Stats
        try {
          const statsRes = await axios.get(`${API_URL}/cars/stats`, config);
          setAdminStats(statsRes.data);
        } catch (e) {
          console.error("Failed to fetch admin statistics", e);
        }

        // Fetch Pending Cars
        const pendingRes = await axios.get(`${API_URL}/cars/pending`, config);
        setAdminPendingCars(pendingRes.data);

        // Fetch Deposit Requests
        const depositsRes = await axios.get(`${API_URL}/wallet/admin/deposits`, config);
        setAdminDeposits(depositsRes.data);

        // Fetch Withdrawals
        const withdrawalsRes = await axios.get(`${API_URL}/wallet/admin/withdrawals`, config);
        setAdminWithdrawals(withdrawalsRes.data);

        // Fetch Users List
        const usersRes = await axios.get(`${API_URL}/users/admin/all`, config);
        setAdminUsers(usersRes.data);
      } else if (activeTab === "favorites") {
        const favsRes = await axios.get(`${API_URL}/favorites/my`, config);
        if (Array.isArray(favsRes.data)) {
          setFavoriteCars(favsRes.data);
        } else {
          setFavoriteCars([]);
        }
      }
    } catch (err: any) {
      console.error("Failed to fetch tab data", err);
      setActionError(err.response?.data?.message || "فشلت عملية سحب البيانات من الخادم.");
    } finally {
      setLoading(false);
    }
  }, [activeTab, token, user]);

  useEffect(() => {
    if (token) {
      loadTabData();
    }
  }, [activeTab, token, loadTabData]);

  // Set Default dates when showing approval modal
  useEffect(() => {
    if (showApproveModal) {
      const now = new Date();
      // Start time now, end time after 3 days
      const end = new Date();
      end.setDate(now.getDate() + 3);

      // format to datetime-local compatible format YYYY-MM-DDThh:mm
      const formatLocal = (d: Date) => {
        const pad = (n: number) => n.toString().padStart(2, "0");
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      };

      setApproveStartTime(formatLocal(now));
      setApproveEndTime(formatLocal(end));
    }
  }, [showApproveModal]);

  // --- ACTIONS ---

  // A. Owner Car Operations
  const handleToggleSold = async (carId: string) => {
    try {
      await axios.patch(`${API_URL}/cars/${carId}/toggle-sold`);
      setActionSuccess("تم تعديل حالة السيارة المعروضة بنجاح.");
      loadTabData();
    } catch (err) {
      setActionError("فشل تعديل حالة السيارة.");
    }
  };

  const handleRequestAuction = async (carId: string) => {
    try {
      await axios.post(`${API_URL}/cars/${carId}/request-auction`);
      setActionSuccess("تم تقديم طلب طرح السيارة للمزاد بنجاح. بانتظار موافقة الإدارة.");
      loadTabData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || "فشل تقديم طلب طرح المزاد.");
    }
  };

  const handleConfirmAuctionSale = async (carId: string) => {
    try {
      await axios.patch(`${API_URL}/cars/${carId}/confirm-auction-sale`);
      setActionSuccess("تم إقرار بيع السيارة بنجاح وصرف المبالغ للطرفين.");
      loadTabData();
    } catch (err) {
      setActionError("فشل تأكيد عملية البيع.");
    }
  };

  const handleRejectAuctionSale = async (carId: string) => {
    try {
      await axios.patch(`${API_URL}/cars/${carId}/reject-auction-sale`);
      setActionSuccess("تم رفض أعلى سعر وإعادة إدراج السيارة للبيع المباشر.");
      loadTabData();
    } catch (err) {
      setActionError("فشل رفض السعر المقترح.");
    }
  };

  const handleConvertToDirectSale = async (carId: string) => {
    try {
      await axios.patch(`${API_URL}/cars/${carId}/convert-to-direct-sale`);
      setActionSuccess("تم تحويل إعلان السيارة بنجاح إلى بيع مباشر فوري.");
      loadTabData();
    } catch (err) {
      setActionError("فشل تحويل المزاد إلى بيع فوري.");
    }
  };

  const handleOwnerDeleteCar = async (carId: string) => {
    if (!window.confirm("هل أنت متأكد من رغبتك في حذف هذا الإعلان نهائياً؟ لا يمكن استرجاع البيانات.")) return;
    try {
      await axios.delete(`${API_URL}/cars/${carId}/owner-delete`);
      setActionSuccess("تم حذف الإعلان بالكامل من المنصة.");
      loadTabData();
    } catch (err) {
      setActionError("فشل حذف الإعلان.");
    }
  };

  const handleToggleFavorite = async (carId: string) => {
    if (!token) return;
    try {
      await axios.post(`${API_URL}/favorites/toggle/${carId}`);
      setFavoriteCars((prev) => prev.filter((fav) => fav.id !== carId));
      setActionSuccess("تمت إزالة السيارة من مفضلتك بنجاح.");
    } catch (err) {
      console.error("Failed to toggle favorite", err);
      setActionError("فشل إلغاء تفضيل السيارة.");
    }
  };

  // B. Wallet Operations
  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositAmount || !depositTxId) {
      alert("يرجى ملء جميع حقول الإيداع المالية للمتابعة.");
      return;
    }

    try {
      let receiptPath = "";
      if (depositReceipt) {
        const fd = new FormData();
        fd.append("files", depositReceipt);
        const uploadRes = await axios.post(`${API_URL}/uploads`, fd, {
          headers: { "Content-Type": "multipart/form-data" }
        });
        receiptPath = `${API_URL}${uploadRes.data.urls[0]}`;
      }

      await axios.post(`${API_URL}/wallet/deposit`, {
        amount: parseFloat(depositAmount),
        transactionId: depositTxId.trim(),
        paymentMethod: depositMethod,
        receiptImage: receiptPath || undefined,
      });

      setActionSuccess("تم إرسال طلب الشحن بنجاح! سيقوم مسؤول التدقيق بمراجعة التحويل وتعبئة رصيدك.");
      setDepositAmount("");
      setDepositTxId("");
      setDepositReceipt(null);
      setDepositReceiptPreview(null);
      loadTabData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || "فشلت عملية تقديم طلب الإيداع.");
    }
  };

  const handleWithdrawalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!withdrawAmount || !withdrawAccount) {
      alert("يرجى تعبئة جميع حقول نموذج طلب السحب.");
      return;
    }

    const amt = parseFloat(withdrawAmount);
    if (amt > balance) {
      alert("عذراً، الرصيد غير المحجوز بمحفظتك لا يكفي لإجراء هذا السحب.");
      return;
    }

    try {
      await axios.post(`${API_URL}/wallet/withdraw`, {
        amount: amt,
        paymentMethod: withdrawMethod,
        recipientAccount: withdrawAccount.trim(),
      });

      setActionSuccess("تم تقديم طلب السحب بنجاح. سيقوم فريق المنصة بتحويل المبلغ لحسابك قريباً.");
      setWithdrawAmount("");
      setWithdrawAccount("");
      loadTabData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || "فشلت عملية تقديم طلب السحب المالي.");
    }
  };

  // C. Settings update
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsName.trim()) return;

    try {
      let avatarUrl = "";
      let coverUrl = "";

      if (settingsAvatar) {
        const fd = new FormData();
        fd.append("files", settingsAvatar);
        const uploadRes = await axios.post(`${API_URL}/uploads`, fd, {
          headers: { "Content-Type": "multipart/form-data" }
        });
        avatarUrl = `${API_URL}${uploadRes.data.urls[0]}`;
      }

      if (settingsCover) {
        const fd = new FormData();
        fd.append("files", settingsCover);
        const uploadRes = await axios.post(`${API_URL}/uploads`, fd, {
          headers: { "Content-Type": "multipart/form-data" }
        });
        coverUrl = `${API_URL}${uploadRes.data.urls[0]}`;
      }

      const payload: any = { name: settingsName.trim() };
      if (avatarUrl) payload.avatar = avatarUrl;
      if (coverUrl) payload.coverImage = coverUrl;

      await axios.patch(`${API_URL}/users/profile`, payload);
      setActionSuccess("تم تحديث معلومات الحساب الشخصية بنجاح! يرجى إعادة تسجيل الدخول لتحديث الواجهات.");
      setSettingsAvatar(null);
      setSettingsCover(null);
      loadTabData();
    } catch (err) {
      setActionError("فشل تحديث الإعدادات الشخصية.");
    }
  };

  // D. Help Support ticket
  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject || !ticketMessage) return;
    setTicketSuccess(true);
    setTicketSubject("");
    setTicketMessage("");
    setTimeout(() => setTicketSuccess(false), 5000);
  };

  // E. Admin Dashboard operations
  const handleApproveCar = async () => {
    if (!showApproveModal) return;
    try {
      await axios.patch(`${API_URL}/cars/${showApproveModal}/approve`, {
        startTime: new Date(approveStartTime).toISOString(),
        endTime: new Date(approveEndTime).toISOString(),
      });
      setActionSuccess("تمت الموافقة على السيارة وإدراجها بنجاح.");
      setShowApproveModal(null);
      loadTabData();
    } catch (err) {
      setActionError("فشل اعتماد موافقة السيارة.");
    }
  };

  const handleRejectCar = async (id: string) => {
    if (!window.confirm("هل أنت متأكد من رفض هذه السيارة؟")) return;
    try {
      await axios.patch(`${API_URL}/cars/${id}/reject`);
      setActionSuccess("تم رفض طرح السيارة.");
      loadTabData();
    } catch (err) {
      setActionError("فشل رفض السيارة.");
    }
  };

  const handleApproveDeposit = async (id: string) => {
    const deposit = adminDeposits.find((d) => d.id === id);
    if (!deposit) return;

    if (
      !window.confirm(
        `هل أنت متأكد من الموافقة على شحن حساب العضو "${deposit.user?.name}" بمبلغ $${deposit.amount?.toLocaleString()}؟`
      )
    )
      return;

    try {
      await axios.post(`${API_URL}/wallet/admin/deposits/${id}/approve`);
      setActionSuccess("تم اعتماد إيصال الشحن وشحن رصيد العضو بنجاح.");
      loadTabData();
    } catch (err) {
      setActionError("فشل اعتماد طلب الإيداع.");
    }
  };

  const handleRejectDeposit = async (id: string) => {
    const deposit = adminDeposits.find((d) => d.id === id);
    if (!deposit) return;

    if (
      !window.confirm(
        `هل أنت متأكد من رفض طلب شحن الرصيد المقدم من العضو "${deposit.user?.name}" بقيمة $${deposit.amount?.toLocaleString()}؟`
      )
    )
      return;

    try {
      await axios.post(`${API_URL}/wallet/admin/deposits/${id}/reject`);
      setActionSuccess("تم رفض طلب الإيداع وحذف العملية.");
      loadTabData();
    } catch (err) {
      setActionError("فشل رفض طلب الإيداع.");
    }
  };

  const handleApproveWithdrawal = async (id: string) => {
    const withdrawal = adminWithdrawals.find((w) => w.id === id);
    if (!withdrawal) return;

    if (
      !window.confirm(
        `هل أنت متأكد من تأكيد الحوالة واعتماد سحب رصيد بقيمة $${withdrawal.amount?.toLocaleString()} للعضو "${withdrawal.user?.name}"؟`
      )
    )
      return;

    try {
      await axios.post(`${API_URL}/wallet/admin/withdrawals/${id}/approve`);
      setActionSuccess("تم اعتماد وتأكيد طلب سحب الرصيد يدوياً.");
      loadTabData();
    } catch (err) {
      setActionError("فشل اعتماد السحب المالي.");
    }
  };

  const handleRejectWithdrawal = async (id: string) => {
    const withdrawal = adminWithdrawals.find((w) => w.id === id);
    if (!withdrawal) return;

    if (
      !window.confirm(
        `هل أنت متأكد من رفض طلب سحب الرصيد المقدم من العضو "${withdrawal.user?.name}" بقيمة $${withdrawal.amount?.toLocaleString()}؟`
      )
    )
      return;

    try {
      await axios.post(`${API_URL}/wallet/admin/withdrawals/${id}/reject`);
      setActionSuccess("تم رفض طلب السحب وإرجاع المبالغ لمحفظة العضو.");
      loadTabData();
    } catch (err) {
      setActionError("فشل رفض طلب السحب.");
    }
  };

  const handleManualAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualPhone.trim()) {
      alert("يرجى إدخال رقم هاتف العضو.");
      return;
    }

    try {
      // Topup Balance
      if (manualBalanceAmount) {
        await axios.post(`${API_URL}/wallet/admin/manual-topup`, {
          phone: manualPhone.trim(),
          amount: parseFloat(manualBalanceAmount),
        });
      }

      // Set Insurance
      if (manualInsuranceAmount) {
        await axios.post(`${API_URL}/wallet/admin/set-insurance`, {
          phone: manualPhone.trim(),
          amount: manualInsuranceAmount === "0" ? null : parseFloat(manualInsuranceAmount),
        });
      }

      setActionSuccess("تم إجراء التعديلات المالية اليدوية على الحساب بنجاح.");
      setManualPhone("");
      setManualBalanceAmount("");
      setManualInsuranceAmount("");
      loadTabData();
    } catch (err: any) {
      setActionError(err.response?.data?.message || "فشلت التعديلات المالية اليدوية.");
    }
  };

  const handleToggleFreeMode = async (currentFree: boolean) => {
    try {
      await axios.post(`${API_URL}/wallet/admin/free-mode`, { isFree: !currentFree });
      setActionSuccess("تم تعديل وضع اشتراط التأمين بالمنصة بنجاح.");
      loadTabData();
    } catch (err) {
      setActionError("فشل تحديث وضع المنصة المجاني.");
    }
  };

  const handleSetMinInsurance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminMinInsuranceInput) return;
    try {
      await axios.post(`${API_URL}/wallet/admin/min-insurance`, { amount: parseFloat(adminMinInsuranceInput) });
      setActionSuccess("تم تعديل الحد الأدنى لتأمين المزاد بنجاح.");
      setAdminMinInsuranceInput("");
      loadTabData();
    } catch (err) {
      setActionError("فشل تعديل قيمة التأمين الأدنى.");
    }
  };

  const handleToggleVerify = async (userId: string) => {
    try {
      await axios.patch(`${API_URL}/users/admin/${userId}/toggle-verify`);
      setActionSuccess("تم تعديل حالة توثيق صالة المعرض بنجاح.");
      loadTabData();
    } catch (err) {
      setActionError("فشل تعديل حالة توثيق العضو.");
    }
  };

  const handleToggleRole = async (userId: string) => {
    try {
      await axios.patch(`${API_URL}/users/admin/${userId}/toggle-role`);
      setActionSuccess("تم تعديل صلاحيات ورتبة المستخدم بنجاح.");
      loadTabData();
    } catch (err) {
      setActionError("فشل تعديل رتبة المستخدم.");
    }
  };

  const handleToggleSuspension = async (userId: string) => {
    const userToToggle = adminUsers.find((u) => u.id === userId);
    if (!userToToggle) return;

    const confirmMsg = userToToggle.isSuspended
      ? `هل أنت متأكد من رغبتك في إعادة تنشيط وتفعيل حساب العضو "${userToToggle.name}"؟`
      : `هل أنت متأكد من رغبتك في تعليق حساب العضو "${userToToggle.name}" ومنعه من المزايدة والتفاعل فوراً؟`;

    if (!window.confirm(confirmMsg)) return;

    try {
      await axios.patch(`${API_URL}/users/admin/${userId}/toggle-suspension`);
      setActionSuccess(
        userToToggle.isSuspended
          ? `تم إعادة تنشيط حساب العضو "${userToToggle.name}" بنجاح.`
          : `تم تعليق حساب العضو "${userToToggle.name}" بنجاح.`
      );
      loadTabData();
    } catch (err) {
      setActionError("فشل تعديل حالة تعليق العضو.");
    }
  };

  const handleAdminDeleteCar = async (carId: string) => {
    if (!window.confirm("هل أنت متأكد من رغبتك كمدير في حذف إعلان هذه السيارة بشكل كامل ونهائي؟")) return;
    try {
      await axios.delete(`${API_URL}/cars/${carId}`);
      setActionSuccess("تم حذف سيارة العضو نهائياً من المنصة.");
      loadTabData();
    } catch (err) {
      setActionError("فشل حذف السيارة كمسؤول.");
    }
  };

  // Helper file previews
  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      setSettingsAvatar(f);
      setSettingsAvatarPreview(URL.createObjectURL(f));
    }
  };

  const handleCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      setSettingsCover(f);
      setSettingsCoverPreview(URL.createObjectURL(f));
    }
  };

  const handleDepositFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      setDepositReceipt(f);
      setDepositReceiptPreview(URL.createObjectURL(f));
    }
  };

  // FAQ mock list in Arabic
  const FAQS = [
    { q: "ما هي شروط المزايدة وطرح السيارات بالمنصة؟", a: "لطرح سيارة في المزاد، يجب أن تتوفر قيمة تأمين لا تقل عن الحد الأدنى المحدد للموقع (أو تفعيل الوضع المجاني للمنصة). يمنحك تأمين المزايدة القدرة على المزايدة بأمان وشفافية لضمان حقوق كافة الأطراف." },
    { q: "كيف يتم شحن وتعبئة رصيد المحفظة المالية؟", a: "يمكنك تعبئة رصيدك عبر إرسال حوالة مالية يدوية بأحد وسائل الدفع السورية المتوفرة (كاش شام، الهرم، الفؤاد، سيريتل كاش)، ثم تسجيل رقم العملية وقيمتها وإرفاق صورة الإيصال ليتم اعتماد رصيدك فوراً من الإدارة." },
    { q: "ما هو تأمين المزاد (Bid Insurance)؟", a: "هو رصيد يتم حجزه بشكل مؤقت عند اشتراكك في المزايدات الحية لضمان جدية الشراء، ويتم إرجاعه كاملاً لمحفظتك فور انتهاء المزاد في حال عدم رسو المزاد عليك." },
    { q: "كيف يمكنني سحب الأرباح والأرصدة المتاحة؟", a: "من خلال قسم كشف الحساب في محفظتك، انقر على زر 'طلب سحب رصيد'، وادخل رقم حساب المستلم والمبلغ غير المحجوز المطلوب سحبه، وسيقوم فريقنا بإجراء الحوالة لك خلال 24 ساعة." }
  ];

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-[#0F1319] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0F1319] text-white text-right" dir="rtl">
      <Navbar />

      {/* Profile Cover & Header */}
      <div className="relative h-64 w-full bg-slate-950 overflow-hidden">
        {user.coverImage ? (
          <img
            src={user.coverImage}
            alt="غلاف الحساب"
            className="w-full h-full object-cover opacity-50"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 30% 50%, rgba(234,179,8,0.3) 0%, transparent 60%), radial-gradient(circle at 80% 20%, rgba(234,179,8,0.15) 0%, transparent 50%)' }} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F1319] via-[#0F1319]/60 to-transparent" />
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-24 pb-24 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* 1. Sidebar tab selection panel */}
          <aside className="lg:col-span-1 space-y-6 sticky top-28">
            
            {/* Card 1: User Profile Card */}
            <div className="bg-card-bg border border-border-color p-6 rounded-3xl text-right flex flex-col items-center text-center shadow-lg">
              <div className="w-20 h-20 rounded-full border-2 border-primary/40 shadow-[0_0_20px_rgba(234,179,8,0.15)] flex items-center justify-center overflow-hidden mb-3 bg-slate-900">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-primary/20 to-slate-800 flex items-center justify-center">
                    <span className="text-2xl font-black text-primary">{user.name.charAt(0)}</span>
                  </div>
                )}
              </div>
              <h2 className="text-base font-bold text-white leading-tight">{user.name}</h2>
              <span className="text-[10px] text-text-gray font-bold mt-1 bg-slate-900 border border-border-color py-1 px-3 rounded-full">
                {user.isShowroom ? "صالة معرض موثقة 🛡️" : "عضو ذهبي مميز"}
              </span>
              <span className="text-[10px] text-primary/80 font-mono mt-1" dir="ltr">{user.phone}</span>
            </div>

            {/* Card 2: Navigation Card */}
            <div className="bg-card-bg border border-border-color p-5 rounded-3xl text-right shadow-lg flex flex-col gap-2">
              <div className="text-[11px] font-extrabold text-text-gray px-2 mb-2 border-r-2 border-primary pr-2">صفحات التحكم</div>
              
              <div className="flex flex-col gap-2">
                {user.isAdmin && (
                  <button
                    onClick={() => setActiveTab("admin")}
                    className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer border flex items-center gap-2.5 justify-end flex-row-reverse text-right ${
                      activeTab === "admin"
                        ? "bg-red-500 border-red-500 text-white shadow-[0_4px_12px_rgba(239,68,68,0.2)]"
                        : "bg-slate-900 border-border-color text-text-gray hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <ShieldAlert size={16} />
                    <span>لوحة الادارة في حساب الادمن</span>
                  </button>
                )}

                <button
                  onClick={() => setActiveTab("auctions")}
                  className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer border flex items-center gap-2.5 justify-end flex-row-reverse text-right ${
                    activeTab === "auctions"
                      ? "bg-primary border-primary text-background shadow-[0_4px_12px_rgba(234,179,8,0.2)] font-black"
                      : "bg-slate-900 border-border-color text-text-gray hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Gavel size={16} />
                  <span>مزاداتي</span>
                </button>

                <button
                  onClick={() => setActiveTab("cars")}
                  className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer border flex items-center gap-2.5 justify-end flex-row-reverse text-right ${
                    activeTab === "cars"
                      ? "bg-primary border-primary text-background shadow-[0_4px_12px_rgba(234,179,8,0.2)] font-black"
                      : "bg-slate-900 border-border-color text-text-gray hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Tag size={16} />
                  <span>سياراتي المعروضة</span>
                </button>

                <button
                  onClick={() => setActiveTab("favorites")}
                  className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer border flex items-center gap-2.5 justify-end flex-row-reverse text-right ${
                    activeTab === "favorites"
                      ? "bg-primary border-primary text-background shadow-[0_4px_12px_rgba(234,179,8,0.2)] font-black"
                      : "bg-slate-900 border-border-color text-text-gray hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Heart size={16} />
                  <span>المفضلة</span>
                </button>

                <button
                  onClick={() => setActiveTab("wallet")}
                  className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer border flex items-center gap-2.5 justify-end flex-row-reverse text-right ${
                    activeTab === "wallet"
                      ? "bg-primary border-primary text-background shadow-[0_4px_12px_rgba(234,179,8,0.2)] font-black"
                      : "bg-slate-900 border-border-color text-text-gray hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Wallet size={16} />
                  <span>طرق الدفع</span>
                </button>

                <button
                  onClick={() => setActiveTab("settings")}
                  className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer border flex items-center gap-2.5 justify-end flex-row-reverse text-right ${
                    activeTab === "settings"
                      ? "bg-primary border-primary text-background shadow-[0_4px_12px_rgba(234,179,8,0.2)] font-black"
                      : "bg-slate-900 border-border-color text-text-gray hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Settings size={16} />
                  <span>اعدادات الحساب</span>
                </button>

                <button
                  onClick={() => setActiveTab("support")}
                  className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer border flex items-center gap-2.5 justify-end flex-row-reverse text-right ${
                    activeTab === "support"
                      ? "bg-primary border-primary text-background shadow-[0_4px_12px_rgba(234,179,8,0.2)] font-black"
                      : "bg-slate-900 border-border-color text-text-gray hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <HelpCircle size={16} />
                  <span>المساعدة والدعم</span>
                </button>

                <div className="h-[1px] bg-border-color/60 my-2" />

                <button
                  onClick={logout}
                  className="w-full py-3 px-4 rounded-xl text-xs font-bold bg-slate-900 hover:bg-red-500/10 hover:text-red-400 text-text-gray transition-colors border border-border-color cursor-pointer flex items-center gap-2.5 justify-end flex-row-reverse text-right"
                >
                  <XCircle size={16} />
                  <span>تسجيل الخروج</span>
                </button>
              </div>
            </div>
          </aside>

          {/* 2. Main active tab viewport container */}
          <section className="lg:col-span-3 space-y-6 text-right">
            
            {loading ? (
              <div className="bg-card-bg border border-border-color p-24 rounded-3xl text-center space-y-4">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-text-gray font-bold text-xs">جاري مزامنة بيانات حسابك وسحب البيانات...</p>
              </div>
            ) : (
              <div className="animate-fade-in space-y-6">

                {/* TAB 1: MY LISTED CARS */}
                {activeTab === "cars" && (
                  <div className="space-y-6">
                    <div className="border-b border-border-color pb-4">
                      <h2 className="text-xl font-black">سياراتي المعروضة بالمنصة</h2>
                      <p className="text-xs text-text-gray mt-1">تتبع عروض البيع المباشر والمزادات التي قمت بطلب طرحها للعامة.</p>
                    </div>

                    {myCars.length === 0 ? (
                      <div className="bg-card-bg border border-border-color p-16 rounded-3xl text-center space-y-6">
                        <div className="w-14 h-14 bg-slate-900 border border-border-color rounded-2xl flex items-center justify-center mx-auto text-text-muted">
                          <Tag size={26} />
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-lg font-bold text-white">لم تقم بطرح سيارات للبيع بعد</h3>
                          <p className="text-xs text-text-gray max-w-sm mx-auto">
                            يمكنك طرح سيارة جديدة للبيع المباشر فوراً بشكل مجاني بالكامل لتظهر في نتائج البحث والصفحة الرئيسية.
                          </p>
                        </div>
                        <Link
                          href="/add-car"
                          className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-background font-bold py-2.5 px-6 rounded-xl text-xs transition-colors"
                        >
                          <PlusCircle size={16} />
                          <span>أضف سيارة للبيع الآن</span>
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {myCars.map((car) => (
                          <div 
                            key={car.id} 
                            className="flex flex-col sm:flex-row items-center gap-4 bg-[#121620]/45 hover:bg-[#161B28] border border-white/5 hover:border-white/10 p-3.5 rounded-2xl transition-all duration-300 text-right w-full"
                          >
                            {/* Right side: Compact luxury thumbnail */}
                            <div className="relative aspect-[16/10] w-full sm:w-36 rounded-xl overflow-hidden bg-slate-950 shrink-0 border border-white/5">
                              <img
                                src={
                                  car.images && car.images[0]
                                    ? car.images[0].startsWith("http")
                                      ? car.images[0]
                                      : `${API_URL}${car.images[0]}`
                                    : "/default-car.jpg"
                                }
                                alt={`${car.make} ${car.model}`}
                                className="w-full h-full object-cover"
                              />
                            </div>

                            {/* Middle side: Details & Status Badges */}
                            <div className="flex-1 min-w-0 space-y-2 text-right w-full">
                              <div className="flex flex-wrap items-center gap-2 flex-row-reverse justify-end sm:justify-start">
                                <h3 className="text-xs sm:text-sm font-black text-white leading-tight">
                                  {car.make} {car.model} ({car.year})
                                </h3>
                                
                                <span className={`text-[9px] font-bold py-0.5 px-2 rounded-md border backdrop-blur-sm ${
                                  car.status === "APPROVED" 
                                    ? "bg-emerald-950/80 border-emerald-500/20 text-emerald-400" 
                                    : car.status === "PENDING"
                                    ? "bg-amber-950/80 border-amber-500/20 text-amber-400"
                                    : "bg-slate-950/80 border-slate-700/80 text-slate-400"
                                }`}>
                                  {car.status === "APPROVED" ? "نشط" : car.status === "PENDING" ? "قيد المراجعة" : "مغلق / مباع"}
                                </span>

                                <span className="text-[9px] font-bold py-0.5 px-2 bg-primary/5 border border-primary/20 rounded-md text-primary">
                                  {car.isAuction ? "مزاد" : "بيع مباشر"}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400 font-medium justify-start flex-row-reverse">
                                <span className="flex items-center gap-1"><Calendar size={11} className="text-primary" /> {new Date(car.createdAt).toLocaleDateString("ar-SY")}</span>
                                {car.location && (
                                  <>
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                                    <span className="flex items-center gap-1"><MapPin size={11} className="text-primary" /> {car.location}</span>
                                  </>
                                )}
                              </div>

                              {/* Price Row inside details */}
                              <div className="inline-flex items-center gap-1.5 bg-[#0F1319]/60 px-3 py-1 rounded-lg border border-white/5 text-[11px] font-black text-white flex-row-reverse">
                                <span className="text-slate-400 font-semibold">{car.isAuction ? "أعلى مزايدة:" : "السعر المطلوب:"}</span>
                                <span className="text-primary font-black">${car.currentBid ? car.currentBid.toLocaleString() : car.startingPrice.toLocaleString()}</span>
                              </div>
                            </div>

                            {/* Left side: Action Controls Stack */}
                            <div className="flex flex-wrap sm:flex-col gap-2 shrink-0 justify-end sm:justify-center w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-white/5">
                              
                              {/* 1. Sold Toggle */}
                              {!car.isAuction && car.status === "APPROVED" && (
                                <button
                                  onClick={() => handleToggleSold(car.id)}
                                  className="h-8 flex items-center justify-center px-4 bg-emerald-600/10 hover:bg-emerald-600 text-emerald-400 hover:text-white font-bold rounded-lg text-[10px] transition-all duration-200 cursor-pointer border border-emerald-500/20"
                                >
                                  علامة: مباع ✅
                                </button>
                              )}
                              
                              {!car.isAuction && car.status === "CLOSED" && (
                                <button
                                  onClick={() => handleToggleSold(car.id)}
                                  className="h-8 flex items-center justify-center px-4 bg-slate-700 hover:bg-slate-650 text-white font-bold rounded-lg text-[10px] transition-all duration-200 cursor-pointer border border-white/5"
                                >
                                  إعادة للعرض 🔄
                                </button>
                              )}

                              {/* 2. Convert to Auction */}
                              {!car.isAuction && car.status === "APPROVED" && (
                                <button
                                  onClick={() => handleRequestAuction(car.id)}
                                  className="h-8 flex items-center justify-center px-4 bg-amber-600/10 hover:bg-amber-600 text-amber-400 hover:text-white font-bold rounded-lg text-[10px] transition-all duration-200 cursor-pointer border border-amber-500/20"
                                >
                                  طرح في المزاد 🔨
                                </button>
                              )}

                              {/* 3. End Auction Sale choices */}
                              {car.isAuction && car.status === "APPROVED" && (
                                <div className="flex gap-1.5 flex-row-reverse sm:flex-col">
                                  <button
                                    onClick={() => handleConfirmAuctionSale(car.id)}
                                    className="h-8 flex items-center justify-center px-4 bg-emerald-600/10 hover:bg-emerald-600 text-emerald-400 hover:text-white font-bold rounded-lg text-[10px] transition-all duration-200 cursor-pointer border border-emerald-500/20"
                                  >
                                    تأكيد البيع ✅
                                  </button>
                                  <button
                                    onClick={() => handleRejectAuctionSale(car.id)}
                                    className="h-8 flex items-center justify-center px-4 bg-rose-600/10 hover:bg-rose-600 text-rose-400 hover:text-white font-bold rounded-lg text-[10px] transition-all duration-200 cursor-pointer border border-rose-500/20"
                                  >
                                    رفض البيع ❌
                                  </button>
                                </div>
                              )}

                              {/* 4. Convert back to direct sale */}
                              {car.isAuction && (
                                <button
                                  onClick={() => handleConvertToDirectSale(car.id)}
                                  className="h-8 flex items-center justify-center px-4 bg-blue-600/10 hover:bg-blue-600 text-blue-400 hover:text-white font-bold rounded-lg text-[10px] transition-all duration-200 cursor-pointer border border-blue-500/20"
                                >
                                  تحويل لبيع مباشر 🏷️
                                </button>
                              )}

                              {/* 5. Delete button */}
                              <button
                                onClick={() => handleOwnerDeleteCar(car.id)}
                                className="h-8 flex items-center justify-center gap-1 px-4 bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white font-bold rounded-lg text-[10px] transition-all duration-200 cursor-pointer border border-red-500/20"
                              >
                                <Trash2 size={11} />
                                <span>حذف نهائي</span>
                              </button>

                          </div>
                        </div>
                      ))}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: MY AUCTIONS */}
                {activeTab === "auctions" && (
                  <div className="space-y-6">
                    <div className="border-b border-border-color pb-4">
                      <h2 className="text-xl font-black">مزاداتي ومزايداتي الحية</h2>
                      <p className="text-xs text-text-gray mt-1">تتبع المبيعات الجارية والمزادات الحالية التي شاركت بوضع عروض مالية عليها.</p>
                    </div>

                    {/* Active bids */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold text-primary flex items-center gap-1.5 justify-end flex-row-reverse">
                        <span className="w-1.5 h-1.5 bg-primary rounded-full animate-ping" />
                        <span>مزادات نشطة تشارك فيها حالياً ({activeBids.length})</span>
                      </h3>

                      {activeBids.length === 0 ? (
                        <div className="bg-card-bg border border-border-color p-10 rounded-2xl text-center text-text-gray text-xs">
                          لا توجد مزايدات جارية نشطة تشارك بها حالياً.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {activeBids.map((b: any) => (
                            <Link href={`/cars/${b.carId}`} key={b.id} className="bg-card-bg border border-border-color p-4 rounded-xl flex items-center gap-3 hover:border-slate-600 transition-colors justify-start flex-row-reverse text-right">
                              <div className="w-16 h-12 rounded-lg bg-slate-900 overflow-hidden border border-border-color shrink-0">
                                <img
                                  src={
                                    b.image
                                      ? b.image.startsWith("http")
                                        ? b.image
                                        : `${API_URL}${b.image}`
                                      : "/default-car.jpg"
                                  }
                                  alt={b.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="flex-1 space-y-1">
                                <h4 className="text-white font-bold text-xs">{b.title}</h4>
                                <div className="flex justify-between items-center text-[10px] text-text-gray flex-row-reverse">
                                  <span>مزايدتك: <span className="text-white font-bold">${b.myAmount?.toLocaleString()}</span></span>
                                  <span>أعلى مزايدة: <span className="text-primary font-bold">${b.currentAmount?.toLocaleString()}</span></span>
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Completed Bids */}
                    <div className="space-y-4 pt-4 border-t border-border-color/60">
                      <h3 className="text-sm font-bold text-text-gray flex items-center gap-1.5 justify-end flex-row-reverse">
                        <Gavel size={14} />
                        <span>المزادات المنتهية السابقة ({completedBids.length})</span>
                      </h3>

                      {completedBids.length === 0 ? (
                        <div className="bg-card-bg border border-border-color p-10 rounded-2xl text-center text-text-gray text-xs">
                          لا توجد مزادات سابقة منتهية مسجلة.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {completedBids.map((b: any) => (
                            <div key={b.id} className="bg-card-bg border border-border-color p-4 rounded-xl flex items-center gap-3 justify-start flex-row-reverse text-right opacity-80">
                              <div className="w-16 h-12 rounded-lg bg-slate-900 overflow-hidden border border-border-color shrink-0">
                                <img
                                  src={
                                    b.image
                                      ? b.image.startsWith("http")
                                        ? b.image
                                        : `${API_URL}${b.image}`
                                      : "/default-car.jpg"
                                  }
                                  alt={b.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="flex-1 space-y-1">
                                <h4 className="text-white font-bold text-xs">{b.title}</h4>
                                <div className="flex justify-between items-center text-[10px] text-text-gray flex-row-reverse">
                                  <span>مزايدتك النهائية: <span className="text-white font-bold">${b.myAmount?.toLocaleString()}</span></span>
                                  <span className={`font-bold ${b.isWinner ? "text-emerald-400" : "text-text-muted"}`}>
                                    {b.isWinner ? "لقد كسبت المزاد! 🎉" : "انتهى المزاد"}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>
                )}

                {/* TAB 3: WALLET & PAYMENT METHODS */}
                {activeTab === "wallet" && (
                  <div className="space-y-6">
                    <div className="border-b border-border-color pb-4">
                      <h2 className="text-xl font-black">المحفظة والعمليات المالية</h2>
                      <p className="text-xs text-text-gray mt-1">شحن الرصيد لتأمين المزايدة ومراجعة كشوف حساب العمليات المالية.</p>
                    </div>

                    {/* Balance Cards summary grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="bg-card-bg border border-border-color p-6 rounded-2xl text-right space-y-1 shadow-md">
                        <span className="text-xs text-text-gray font-bold">الرصيد المتاح غير المحجوز</span>
                        <div className="text-3xl font-black text-primary drop-shadow-[0_0_8px_rgba(234,179,8,0.2)]">
                          ${balance?.toLocaleString()}
                        </div>
                        <span className="text-[10px] text-text-muted block">قابل للاستخدام المباشر أو السحب</span>
                      </div>

                      <div className="bg-card-bg border border-border-color p-6 rounded-2xl text-right space-y-1 shadow-md">
                        <span className="text-xs text-text-gray font-bold">رصيد تأمين المزاد المحجوز</span>
                        <div className="text-3xl font-black text-white">
                          ${bidInsurance?.toLocaleString()}
                        </div>
                        <span className="text-[10px] text-text-muted block">تأمين محجوز للمزايدات الفعالة</span>
                      </div>
                    </div>

                    {/* Platforms basic financial terms settings indicator */}
                    <div className="bg-primary/10 border border-primary/20 p-4 rounded-xl flex gap-3 items-center justify-start flex-row-reverse text-right text-xs">
                      <ShieldCheck className="text-primary shrink-0" size={20} />
                      <div className="space-y-0.5">
                        <span className="text-white font-bold block">شروط الاشتراك بالمزادات الحية بالمنصة:</span>
                        <p className="text-text-gray">
                          {isFreeMode 
                            ? "المنصة مفعلة حالياً بالوضع المجاني بالكامل بدون اشتراط رصيد تأمين لدخول المزايدات." 
                            : `يجب توفير رصيد تأمين في محفظتك لا يقل عن $${minInsurance} لتتمكن من وضع مزايدة على السيارات.`
                          }
                        </p>
                      </div>
                    </div>

                    {/* Action forms for Deposit or Withdrawals */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border-color/60">
                      
                      {/* Deposit Request Form */}
                      <form onSubmit={handleDepositSubmit} className="bg-card-bg border border-border-color p-6 rounded-2xl space-y-4">
                        <h3 className="text-sm font-black text-white border-r-2 border-primary pr-2">طلب شحن وتعبئة الرصيد</h3>
                        
                        <div>
                          <label className="block text-[10px] font-bold text-text-gray mb-1">المبلغ المراد شحنه ($) *</label>
                          <input
                            type="number"
                            placeholder="مثال: 500"
                            value={depositAmount}
                            onChange={(e) => setDepositAmount(e.target.value)}
                            className="w-full bg-background border border-border-color rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-primary text-right"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-text-gray mb-1">رقم الحوالة / التحويل (Transaction ID) *</label>
                          <input
                            type="text"
                            placeholder="أدخل رقم العملية..."
                            value={depositTxId}
                            onChange={(e) => setDepositTxId(e.target.value)}
                            className="w-full bg-background border border-border-color rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-primary text-right"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-text-gray mb-1">وسيلة الدفع المستخدمة *</label>
                          <select
                            value={depositMethod}
                            onChange={(e) => setDepositMethod(e.target.value)}
                            className="w-full bg-background border border-border-color rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-primary text-right"
                          >
                            {PAYMENT_METHODS.map((m) => (
                              <option key={m} value={m} className="bg-card-bg">{m}</option>
                            ))}
                          </select>
                        </div>

                        {/* File preview uploader for receipt */}
                        <div>
                          <label className="block text-[10px] font-bold text-text-gray mb-1">صورة إيصال التحويل (اختياري)</label>
                          <div className="relative border border-dashed border-border-color rounded-xl p-4 text-center bg-background/50 flex flex-col items-center justify-center cursor-pointer hover:border-slate-500">
                            <input type="file" accept="image/*" onChange={handleDepositFile} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                            <Camera size={16} className="text-primary mb-1" />
                            <span className="text-[10px] font-bold text-white">اضغط لإرفاق إيصال الحوالة</span>
                          </div>
                          {depositReceiptPreview && (
                            <div className="mt-2 w-16 h-16 rounded-lg overflow-hidden border border-border-color">
                              <img src={depositReceiptPreview} className="w-full h-full object-cover" alt="إيصال" />
                            </div>
                          )}
                        </div>

                        <button
                          type="submit"
                          className="w-full bg-primary hover:bg-primary-hover text-background font-black py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                        >
                          إرسال طلب الإيداع
                        </button>
                      </form>

                      {/* Withdrawal Request Form */}
                      <form onSubmit={handleWithdrawalSubmit} className="bg-card-bg border border-border-color p-6 rounded-2xl space-y-4">
                        <h3 className="text-sm font-black text-white border-r-2 border-primary pr-2">طلب سحب رصيد مالي</h3>

                        <div>
                          <label className="block text-[10px] font-bold text-text-gray mb-1">المبلغ المطلوب سحبه ($) *</label>
                          <input
                            type="number"
                            placeholder="مثال: 200"
                            value={withdrawAmount}
                            onChange={(e) => setWithdrawAmount(e.target.value)}
                            className="w-full bg-background border border-border-color rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-primary text-right"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-text-gray mb-1">طريقة استلام الحوالة *</label>
                          <select
                            value={withdrawMethod}
                            onChange={(e) => setWithdrawMethod(e.target.value)}
                            className="w-full bg-background border border-border-color rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-primary text-right"
                          >
                            {PAYMENT_METHODS.map((m) => (
                              <option key={m} value={m} className="bg-card-bg">{m}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-text-gray mb-1">تفاصيل حساب/رقم المستلم للتحويل *</label>
                          <textarea
                            placeholder="ادخل الاسم الكامل ورقم الهاتف أو رقم المحفظة المستلمة..."
                            rows={3}
                            value={withdrawAccount}
                            onChange={(e) => setWithdrawAccount(e.target.value)}
                            className="w-full bg-background border border-border-color rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-primary text-right resize-none placeholder-text-muted"
                            required
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full bg-slate-800 hover:bg-slate-750 text-white font-bold py-2.5 rounded-xl text-xs border border-border-color transition-colors cursor-pointer"
                        >
                          تقديم طلب سحب الرصيد
                        </button>
                      </form>

                    </div>

                    {/* Transaction history list */}
                    <div className="space-y-4 pt-4 border-t border-border-color/60">
                      <h3 className="text-sm font-bold text-text-gray flex items-center gap-1.5 justify-end flex-row-reverse">
                        <ArrowUpDown size={14} />
                        <span>جدول كشف الحساب والعمليات المالية ({txHistory.length})</span>
                      </h3>

                      {txHistory.length === 0 ? (
                        <div className="bg-card-bg border border-border-color p-10 rounded-2xl text-center text-text-gray text-xs">
                          لا توجد أي معاملات سابقة مسجلة.
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-border-color rounded-2xl">
                          <table className="w-full text-xs text-right border-collapse">
                            <thead>
                              <tr className="bg-slate-900/80 border-b border-border-color text-text-gray">
                                <th className="p-3">القيمة ($)</th>
                                <th className="p-3">النوع</th>
                                <th className="p-3">وسيلة الدفع</th>
                                <th className="p-3">الحالة</th>
                                <th className="p-3">تاريخ العملية</th>
                              </tr>
                            </thead>
                            <tbody>
                              {txHistory.map((tx) => (
                                <tr key={tx.id} className="border-b border-border-color hover:bg-slate-900/30">
                                  <td className="p-3 font-mono font-bold">${tx.amount?.toLocaleString()}</td>
                                  <td className="p-3">
                                    <span className={`font-bold ${
                                      tx.type === "DEPOSIT" ? "text-emerald-400" :
                                      tx.type === "COMMISSION" ? "text-rose-400" :
                                      "text-amber-400"
                                    }`}>
                                      {tx.type === "DEPOSIT" ? "شحن رصيد إيداع" :
                                       tx.type === "WITHDRAW" ? "سحب رصيد" :
                                       tx.type === "LOCK" ? "تأمين المزايدة" :
                                       tx.type === "RELEASE" ? "فك تأمين المزايدة" :
                                       tx.type === "COMMISSION" ? "عمولة اتمام الصفقة" :
                                       tx.type}
                                    </span>
                                  </td>
                                  <td className="p-3 text-text-gray">{tx.paymentMethod || "دفع المنصة اليدوي"}</td>
                                  <td className="p-3">
                                    <span className={`inline-block py-0.5 px-2 rounded-full font-bold text-[10px] ${
                                      tx.status === "APPROVED" 
                                        ? "bg-emerald-950 text-emerald-400" 
                                        : tx.status === "PENDING"
                                        ? "bg-amber-950 text-amber-400"
                                        : "bg-rose-950 text-rose-400"
                                    }`}>
                                      {tx.status === "APPROVED" ? "مقبول" : tx.status === "PENDING" ? "قيد المراجعة" : "مرفوض"}
                                    </span>
                                  </td>
                                  <td className="p-3 text-text-muted">{new Date(tx.createdAt).toLocaleDateString("ar-SY")}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                  </div>
                )}

                {/* TAB: FAVORITES */}
                {activeTab === "favorites" && (
                  <div className="space-y-6">
                    <div className="border-b border-border-color pb-4">
                      <h2 className="text-xl font-black">سياراتي المفضلة</h2>
                      <p className="text-xs text-text-gray mt-1">تتبع تحديثات أسعار سياراتك المعجب بها وسرعة الوصول إليها.</p>
                    </div>
                    {favoriteCars.length === 0 ? (
                      <div className="bg-card-bg border border-border-color p-16 rounded-3xl text-center space-y-4">
                        <div className="w-14 h-14 bg-slate-900 border border-border-color rounded-2xl flex items-center justify-center mx-auto text-text-muted">
                          <Heart size={26} className="text-primary" />
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-lg font-bold text-white">قائمة مفضلتك فارغة حالياً</h3>
                          <p className="text-xs text-text-gray max-w-xs mx-auto">عند تصفحك للسيارات، انقر على زر القلب لحفظها هنا ومتابعتها.</p>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {favoriteCars.map((fav) => (
                          <div key={fav.id} className="group relative bg-card-bg border border-border-color rounded-2xl overflow-hidden hover:border-slate-600 transition-all duration-300 flex flex-col h-full transform hover:-translate-y-1 hover:shadow-2xl text-right">
                            <button onClick={() => handleToggleFavorite(fav.id)} className="absolute top-3 left-3 z-10 p-2 rounded-xl bg-background/80 hover:bg-background backdrop-blur-sm border border-primary/20 text-primary transition-all duration-200 shadow-md cursor-pointer">
                              <Heart size={16} className="fill-primary text-primary" />
                            </button>
                            <Link href={`/cars/${fav.id}`} className="flex flex-col h-full">
                              <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-950">
                                <img src={fav.image || "/default-car.jpg"} alt={fav.title} className="w-full h-full object-cover" />
                              </div>
                              <div className="p-5 flex flex-col flex-1">
                                <h3 className="text-white font-bold text-base leading-snug">{fav.title}</h3>
                                <div className="h-[1px] bg-slate-800/80 my-3 mt-auto" />
                                <div className="flex justify-between items-center flex-row-reverse">
                                  <div className="text-right">
                                    <span className="text-[10px] block text-text-muted font-bold">آخر قيمة مزايدة/سعر</span>
                                    <span className="text-white font-black text-lg">${fav.price?.toLocaleString()}</span>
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
                  </div>
                )}

                {/* TAB 4: ACCOUNT SETTINGS */}
                {activeTab === "settings" && (
                  <form onSubmit={handleUpdateProfile} className="bg-card-bg border border-border-color p-8 rounded-3xl space-y-6">
                    <div className="border-b border-border-color pb-4">
                      <h2 className="text-xl font-black">إعدادات الحساب والملف الشخصي</h2>
                      <p className="text-xs text-text-gray mt-1">تحديث بيانات اسمك وصورك المعروضة بالمنصة بكافة الصفحات.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Name input */}
                      <div className="col-span-2">
                        <label className="block text-xs font-bold text-text-gray mb-2">الاسم المعروض بالمنصة *</label>
                        <input
                          type="text"
                          value={settingsName}
                          onChange={(e) => setSettingsName(e.target.value)}
                          className="w-full bg-background border border-border-color rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-primary text-right"
                          required
                        />
                      </div>

                      {/* Cover Photo */}
                      <div className="space-y-3">
                        <label className="block text-xs font-bold text-text-gray">صورة الغلاف للحساب</label>
                        <div className="relative border border-dashed border-border-color rounded-2xl p-6 text-center bg-background/50 flex flex-col items-center justify-center cursor-pointer hover:border-slate-500">
                          <input type="file" accept="image/*" onChange={handleCoverFile} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                          <Camera size={20} className="text-primary mb-2" />
                          <span className="text-xs font-bold text-white">اختر صورة غلاف جديدة</span>
                          <span className="text-[10px] text-text-muted mt-1">تظهر أعلى صفحة معرضك</span>
                        </div>
                        {settingsCoverPreview && (
                          <div className="w-full h-20 rounded-xl overflow-hidden border border-border-color bg-slate-900">
                            <img src={settingsCoverPreview} className="w-full h-full object-cover" alt="معاينة الغلاف" />
                          </div>
                        )}
                      </div>

                      {/* Avatar Photo */}
                      <div className="space-y-3">
                        <label className="block text-xs font-bold text-text-gray">الصورة الشخصية / الشعار</label>
                        <div className="relative border border-dashed border-border-color rounded-2xl p-6 text-center bg-background/50 flex flex-col items-center justify-center cursor-pointer hover:border-slate-500">
                          <input type="file" accept="image/*" onChange={handleAvatarFile} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                          <Camera size={20} className="text-primary mb-2" />
                          <span className="text-xs font-bold text-white">اختر صورة الملف الشخصي</span>
                          <span className="text-[10px] text-text-muted mt-1">تظهر بجانب اسمك وصالة العرض</span>
                        </div>
                        {settingsAvatarPreview && (
                          <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-primary mx-auto">
                            <img src={settingsAvatarPreview} className="w-full h-full object-cover" alt="معاينة الأفتار" />
                          </div>
                        )}
                      </div>

                    </div>

                    <button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary-hover text-background font-black py-3 rounded-2xl text-xs transition-colors cursor-pointer"
                    >
                      تحديث إعدادات الحساب الشخصية
                    </button>
                  </form>
                )}

                {/* TAB 5: HELP & SUPPORT */}
                {activeTab === "support" && (
                  <div className="space-y-6">
                    <div className="border-b border-border-color pb-4">
                      <h2 className="text-xl font-black">المساعدة والدعم الفني</h2>
                      <p className="text-xs text-text-gray mt-1">ابحث في دليل الأسئلة الشائعة أو تواصل فوراً مع مكتب الدعم والمساندة الفنية.</p>
                    </div>

                    {/* FAQ Collapsible Accordions list */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-black text-white border-r-2 border-primary pr-2 mb-4">الأسئلة الشائعة والإرشادات</h3>
                      
                      {FAQS.map((faq, i) => (
                        <div key={i} className="bg-card-bg border border-border-color rounded-2xl overflow-hidden">
                          <button
                            onClick={() => setOpenFaqIndex(openFaqIndex === i ? null : i)}
                            className="w-full p-4 flex justify-between items-center text-xs font-bold text-white flex-row-reverse text-right hover:bg-slate-900/30 transition-colors cursor-pointer"
                          >
                            <span>{faq.q}</span>
                            {openFaqIndex === i ? <ChevronUp size={16} className="text-primary" /> : <ChevronDown size={16} className="text-primary" />}
                          </button>
                          {openFaqIndex === i && (
                            <div className="px-4 pb-4 text-xs text-text-gray leading-relaxed border-t border-border-color/40 pt-3 bg-slate-950/20">
                              {faq.a}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Ticket Form simulation & Contacts support channels */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border-color/60">
                      
                      {/* Ticket Mock Form */}
                      <form onSubmit={handleTicketSubmit} className="bg-card-bg border border-border-color p-6 rounded-2xl space-y-4">
                        <h3 className="text-sm font-black text-white border-r-2 border-primary pr-2">تقديم تذكرة دعم جديدة</h3>

                        {ticketSuccess && (
                          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold rounded-xl text-center">
                            تم إرسال تذكرتك بنجاح! سيقوم الدعم بالرد بالدردشات.
                          </div>
                        )}

                        <div>
                          <label className="block text-[10px] font-bold text-text-gray mb-1">موضوع الاستفسار *</label>
                          <input
                            type="text"
                            placeholder="مثال: استفسار بخصوص شحن المحفظة..."
                            value={ticketSubject}
                            onChange={(e) => setTicketSubject(e.target.value)}
                            className="w-full bg-background border border-border-color rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-primary text-right"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-text-gray mb-1">تفاصيل المشكلة / الرسالة *</label>
                          <textarea
                            placeholder="يرجى كتابة كافة التفاصيل لنتمكن من مساعدتك بأفضل شكل..."
                            rows={4}
                            value={ticketMessage}
                            onChange={(e) => setTicketMessage(e.target.value)}
                            className="w-full bg-background border border-border-color rounded-xl p-3 text-xs text-white focus:outline-none focus:border-primary text-right resize-none placeholder-text-muted"
                            required
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full bg-primary hover:bg-primary-hover text-background font-black py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                        >
                          إرسال التذكرة للدعم الفني
                        </button>
                      </form>

                      {/* Direct Support Chat Shortcut */}
                      <div className="bg-card-bg border border-border-color p-6 rounded-2xl space-y-6 flex flex-col justify-between">
                        <div className="space-y-4">
                          <h3 className="text-sm font-black text-white border-r-2 border-primary pr-2">مكتب الاتصال والدعم الفوري</h3>
                          <p className="text-xs text-text-gray leading-relaxed">
                            يتواجد مهندسو ومسؤولو الدعم المالي والتقني لمنصة سووم طوال 24 ساعة للرد على مكالماتكم وتنسيق التحويلات فورياً عبر قنوات الدعم الحية.
                          </p>
                        </div>

                        <div className="space-y-3">
                          <Link
                            href="/chat?recipientId=support"
                            className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-background font-black py-3 rounded-xl transition-all text-xs"
                          >
                            <MessageSquare size={16} />
                            <span>فتح شات دردشة مع الدعم الفني</span>
                          </Link>
                          
                          <a
                            href="tel:+963900000000"
                            className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-750 text-white font-bold py-3 rounded-xl border border-border-color transition-colors text-xs flex-row-reverse"
                          >
                            <Phone size={16} className="text-primary" />
                            <span>مكالمة هاتفية: 900000 09</span>
                          </a>
                        </div>
                      </div>

                    </div>

                  </div>
                )}

                {/* TAB 6: ADMIN PANEL (VISIBLE TO ADMINS ONLY) */}
                {activeTab === "admin" && user.isAdmin && (
                  <div className="space-y-8 text-right">
                    
                    {/* General Stats section */}
                    <div className="border-b border-border-color pb-4">
                      <h2 className="text-xl font-black text-rose-400">لوحة تحكم المسؤول (Admin Dashboard)</h2>
                      <p className="text-xs text-text-gray mt-1">مراجعة واعتماد إعلانات السيارات، وموافقة عمليات المحفظة المالية للمستخدمين في سوريا.</p>
                    </div>

                    {adminStats && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-card-bg border border-border-color p-4 rounded-xl text-right">
                          <span className="text-[10px] text-text-gray block font-bold">إجمالي السيارات المعروضة</span>
                          <span className="text-2xl font-black text-white">{adminStats.totalCars || 0}</span>
                        </div>
                        <div className="bg-card-bg border border-border-color p-4 rounded-xl text-right">
                          <span className="text-[10px] text-text-gray block font-bold">المزادات النشطة الجارية</span>
                          <span className="text-2xl font-black text-primary">{adminStats.activeAuctions || 0}</span>
                        </div>
                        <div className="bg-card-bg border border-border-color p-4 rounded-xl text-right">
                          <span className="text-[10px] text-text-gray block font-bold">أعضاء المنصة المسجلين</span>
                          <span className="text-2xl font-black text-white">{adminStats.totalUsers || 0}</span>
                        </div>
                        <div className="bg-card-bg border border-border-color p-4 rounded-xl text-right">
                          <span className="text-[10px] text-text-gray block font-bold">سيارات قيد المراجعة</span>
                          <span className="text-2xl font-black text-amber-400">{adminPendingCars.length}</span>
                        </div>
                      </div>
                    )}

                    {/* Platform Free settings panel */}
                    <div className="bg-card-bg border border-border-color p-6 rounded-2xl space-y-6">
                      <h3 className="text-sm font-black text-white border-r-2 border-primary pr-2">إعدادات المنصة المالية</h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center flex-row-reverse">
                        
                        <div className="flex items-center justify-between bg-slate-900 border border-border-color p-4 rounded-xl flex-row-reverse">
                          <div className="text-right">
                            <span className="text-xs font-bold text-white block">وضع الاشتراك المالي المجاني:</span>
                            <span className="text-[10px] text-text-gray">يسمح للأعضاء بدخول المزادات بدون فحص رصيد التأمين.</span>
                          </div>
                          <button
                            onClick={() => handleToggleFreeMode(isFreeMode)}
                            className={`py-1.5 px-4 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                              isFreeMode 
                                ? "bg-emerald-600 hover:bg-emerald-500 text-white" 
                                : "bg-slate-700 hover:bg-slate-650 text-text-gray"
                            }`}
                          >
                            {isFreeMode ? "مفعل (مجاني) 🔓" : "مغلق (مقيد) 🔒"}
                          </button>
                        </div>

                        <form onSubmit={handleSetMinInsurance} className="flex gap-2 items-center flex-row-reverse">
                          <div className="flex-1 text-right">
                            <label className="block text-[10px] font-bold text-text-gray mb-1">الحد الأدنى لتأمين المزاد الحالي ($)</label>
                            <div className="flex gap-2">
                              <input
                                type="number"
                                placeholder={`الحالي: $${minInsurance}`}
                                value={adminMinInsuranceInput}
                                onChange={(e) => setAdminMinInsuranceInput(e.target.value)}
                                className="bg-background border border-border-color rounded-xl py-2 px-3 text-xs text-white focus:outline-none text-right flex-1"
                              />
                              <button type="submit" className="bg-primary text-background font-black px-4 rounded-xl text-xs cursor-pointer">حفظ</button>
                            </div>
                          </div>
                        </form>

                      </div>
                    </div>

                    {/* Pending approvals listings grid */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-black text-white border-r-2 border-primary pr-2">سيارات بانتظار موافقة الطرح ({adminPendingCars.length})</h3>

                      {adminPendingCars.length === 0 ? (
                        <div className="bg-slate-900/30 border border-border-color p-8 rounded-2xl text-center text-text-gray text-xs">
                          لا توجد أي سيارات بانتظار المراجعة حالياً.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {adminPendingCars.map((car) => (
                            <div key={car.id} className="bg-card-bg border border-border-color p-5 rounded-2xl space-y-4 flex flex-col justify-between">
                              <div className="space-y-1">
                                <h4 className="text-white font-bold text-xs">{car.make} {car.model} ({car.year})</h4>
                                <div className="flex justify-between items-center text-[10px] text-text-gray flex-row-reverse">
                                  <span>السعر المطلوب: <span className="text-white font-bold">${car.startingPrice?.toLocaleString()}</span></span>
                                  <span>المالك: <span className="text-white">{car.owner?.name || "عضو"}</span></span>
                                </div>
                                <span className="text-[9px] text-text-muted block mt-1" dir="ltr">{car.owner?.phone}</span>
                              </div>

                              <div className="flex gap-2">
                                <button
                                  onClick={() => setShowApproveModal(car.id)}
                                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-xl text-[10px] transition-colors cursor-pointer"
                                >
                                  قبول واعتماد المزاد
                                </button>
                                <button
                                  onClick={() => handleRejectCar(car.id)}
                                  className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-bold py-2 rounded-xl text-[10px] transition-colors cursor-pointer"
                                >
                                  رفض الإعلان
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Deposit receipts pending manager validation */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-black text-white border-r-2 border-primary pr-2">طلبات شحن المحفظة الحالية قيد الانتظار ({adminDeposits.filter((d) => d.status === "PENDING").length})</h3>

                      {adminDeposits.filter((d) => d.status === "PENDING").length === 0 ? (
                        <div className="bg-slate-900/30 border border-border-color p-8 rounded-2xl text-center text-text-gray text-xs">
                          لا توجد طلبات إيداع قيد المراجعة حالياً.
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-border-color rounded-2xl bg-card-bg">
                          <table className="w-full text-xs text-right border-collapse">
                            <thead>
                              <tr className="bg-slate-900 border-b border-border-color text-text-gray">
                                <th className="p-3">العضو</th>
                                <th className="p-3">المبلغ ($)</th>
                                <th className="p-3">وسيلة الدفع</th>
                                <th className="p-3">رقم العملية</th>
                                <th className="p-3">الإيصال</th>
                                <th className="p-3">الإجراءات</th>
                              </tr>
                            </thead>
                            <tbody>
                              {adminDeposits.filter((d) => d.status === "PENDING").map((dep) => (
                                <tr key={dep.id} className="border-b border-border-color hover:bg-slate-900/10">
                                  <td className="p-3">
                                    <div className="font-bold">{dep.user?.name}</div>
                                    <div className="text-[9px] text-text-muted" dir="ltr">{dep.user?.phone}</div>
                                  </td>
                                  <td className="p-3 font-mono font-black">${dep.amount}</td>
                                  <td className="p-3 text-text-gray">{dep.paymentMethod}</td>
                                  <td className="p-3 font-mono text-text-gray">{dep.transactionId}</td>
                                  <td className="p-3">
                                    {dep.receiptImage ? (
                                      <a href={dep.receiptImage} target="_blank" rel="noopener noreferrer" className="text-primary underline font-bold">عرض الصورة</a>
                                    ) : <span className="text-text-muted">لا يوجد</span>}
                                  </td>
                                  <td className="p-3 flex gap-1.5">
                                    <button onClick={() => handleApproveDeposit(dep.id)} className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1 px-2.5 rounded-lg text-[9px] cursor-pointer">شحن</button>
                                    <button onClick={() => handleRejectDeposit(dep.id)} className="bg-rose-600 hover:bg-rose-500 text-white font-bold py-1 px-2.5 rounded-lg text-[9px] cursor-pointer">رفض</button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Withdrawal requests pending manager settlement */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-black text-white border-r-2 border-primary pr-2">طلبات سحب الرصيد المالية قيد الانتظار ({adminWithdrawals.filter((w) => w.status === "PENDING").length})</h3>

                      {adminWithdrawals.filter((w) => w.status === "PENDING").length === 0 ? (
                        <div className="bg-slate-900/30 border border-border-color p-8 rounded-2xl text-center text-text-gray text-xs">
                          لا توجد طلبات سحب رصيد معلقة.
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-border-color rounded-2xl bg-card-bg">
                          <table className="w-full text-xs text-right border-collapse">
                            <thead>
                              <tr className="bg-slate-900 border-b border-border-color text-text-gray">
                                <th className="p-3">العضو</th>
                                <th className="p-3">القيمة ($)</th>
                                <th className="p-3">وسيلة الاستلام</th>
                                <th className="p-3">تفاصيل الحساب</th>
                                <th className="p-3">الحالة</th>
                                <th className="p-3">الإجراءات</th>
                              </tr>
                            </thead>
                            <tbody>
                              {adminWithdrawals.filter((w) => w.status === "PENDING").map((w) => (
                                <tr key={w.id} className="border-b border-border-color hover:bg-slate-900/10">
                                  <td className="p-3">
                                    <div className="font-bold">{w.user?.name}</div>
                                    <div className="text-[9px] text-text-muted" dir="ltr">{w.user?.phone}</div>
                                  </td>
                                  <td className="p-3 font-mono font-black">${w.amount}</td>
                                  <td className="p-3 text-text-gray">{w.paymentMethod}</td>
                                  <td className="p-3 text-text-gray max-w-xs truncate">{w.recipientAccount}</td>
                                  <td className="p-3 text-amber-400 font-bold">{w.status === "PENDING" ? "قيد الانتظار" : "معلق"}</td>
                                  <td className="p-3 flex gap-1.5">
                                    <button onClick={() => handleApproveWithdrawal(w.id)} className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1 px-2.5 rounded-lg text-[9px] cursor-pointer">تأكيد الحوالة</button>
                                    <button onClick={() => handleRejectWithdrawal(w.id)} className="bg-rose-600 hover:bg-rose-500 text-white font-bold py-1 px-2.5 rounded-lg text-[9px] cursor-pointer">رفض</button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Manual adjusts form panel */}
                    <form onSubmit={handleManualAdjustSubmit} className="bg-card-bg border border-border-color p-6 rounded-2xl space-y-6">
                      <h3 className="text-sm font-black text-white border-r-2 border-primary pr-2">تعديل الأرصدة يدوياً لأي عضو</h3>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-row-reverse text-right">
                        <div>
                          <label className="block text-[10px] font-bold text-text-gray mb-1">رقم هاتف العضو المسجل *</label>
                          <input
                            type="text"
                            placeholder="مثال: 0933333333"
                            value={manualPhone}
                            onChange={(e) => setManualPhone(e.target.value)}
                            className="w-full bg-background border border-border-color rounded-xl py-2.5 px-3 text-xs text-white focus:outline-none focus:border-primary text-right"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-text-gray mb-1">شحن رصيد إضافي ($) (اختياري)</label>
                          <input
                            type="number"
                            placeholder="أدخل قيمة الشحن..."
                            value={manualBalanceAmount}
                            onChange={(e) => setManualBalanceAmount(e.target.value)}
                            className="w-full bg-background border border-border-color rounded-xl py-2.5 px-3 text-xs text-white focus:outline-none focus:border-primary text-right"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-text-gray mb-1">تحديد مبلغ التأمين يدوي ($) (اختياري)</label>
                          <input
                            type="number"
                            placeholder="ادخل قيمة التأمين (0 للإلغاء)..."
                            value={manualInsuranceAmount}
                            onChange={(e) => setManualInsuranceAmount(e.target.value)}
                            className="w-full bg-background border border-border-color rounded-xl py-2.5 px-3 text-xs text-white focus:outline-none focus:border-primary text-right"
                          />
                        </div>
                      </div>

                      <button type="submit" className="w-full bg-slate-800 hover:bg-slate-750 text-white font-bold py-2.5 rounded-xl border border-border-color text-xs transition-colors cursor-pointer">حفظ وتعديل الرصيد يدوياً</button>
                    </form>

                    {/* Registered users role/showroom verify management */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-black text-white border-r-2 border-primary pr-2">إدارة ورتب الأعضاء وتوثيق المعارض ({adminUsers.length})</h3>

                      <div className="overflow-x-auto border border-border-color rounded-2xl bg-card-bg">
                        <table className="w-full text-xs text-right border-collapse">
                          <thead>
                            <tr className="bg-slate-900 border-b border-border-color text-text-gray">
                              <th className="p-3">الاسم ورقم الهاتف</th>
                              <th className="p-3">الرصيد المتاح</th>
                              <th className="p-3">رصيد التأمين</th>
                              <th className="p-3">صلاحيات المسؤول</th>
                              <th className="p-3">توثيق صالة معرض</th>
                              <th className="p-3">حالة الحساب</th>
                              <th className="p-3">الإجراءات</th>
                            </tr>
                          </thead>
                          <tbody>
                            {adminUsers.map((u) => (
                              <tr key={u.id} className="border-b border-border-color hover:bg-slate-900/10">
                                <td className="p-3">
                                  <div className="font-bold">{u.name}</div>
                                  <div className="text-[10px] text-text-muted font-mono" dir="ltr">{u.phone}</div>
                                  <div className="text-[9px] text-text-gray mt-0.5">انضم: {new Date(u.createdAt).toLocaleDateString("ar-SY")}</div>
                                </td>
                                <td className="p-3 font-mono font-bold">${u.balance?.toLocaleString()}</td>
                                <td className="p-3 font-mono text-text-gray">${u.bidInsurance !== null ? u.bidInsurance?.toLocaleString() : "افتراضي"}</td>
                                <td className="p-3">
                                  <span className={`inline-block py-0.5 px-2 rounded-full font-bold text-[9px] ${
                                    u.role === "ADMIN" ? "bg-rose-950 text-rose-400" : "bg-slate-800 text-text-gray"
                                  }`}>
                                    {u.role === "ADMIN" ? "مسؤول (Admin)" : "عضو عادي"}
                                  </span>
                                </td>
                                <td className="p-3">
                                  <span className={`inline-block py-0.5 px-2 rounded-full font-bold text-[9px] ${
                                    u.isVerified ? "bg-emerald-950 text-emerald-400" : "bg-slate-800 text-text-gray"
                                  }`}>
                                    {u.isVerified ? "معرض موثق 🛡️" : "غير موثق"}
                                  </span>
                                </td>
                                <td className="p-3">
                                  <span className={`inline-block py-0.5 px-2 rounded-full font-bold text-[9px] ${
                                    u.isSuspended ? "bg-red-950 text-red-400" : "bg-emerald-950 text-emerald-400"
                                  }`}>
                                    {u.isSuspended ? "معلق 🔴" : "نشط 🟢"}
                                  </span>
                                </td>
                                <td className="p-3 space-x-1 space-x-reverse flex">
                                  <button onClick={() => handleToggleVerify(u.id)} className="bg-slate-800 hover:bg-slate-700 text-primary border border-border-color font-bold py-1 px-2 rounded text-[9px] cursor-pointer">
                                    {u.isVerified ? "إلغاء التوثيق" : "توثيق معرض"}
                                  </button>
                                  <button onClick={() => handleToggleRole(u.id)} className="bg-slate-800 hover:bg-slate-700 text-white border border-border-color font-bold py-1 px-2 rounded text-[9px] cursor-pointer">
                                    تغيير الصلاحيات
                                  </button>
                                  <button 
                                    onClick={() => handleToggleSuspension(u.id)} 
                                    className={`font-bold py-1 px-2 rounded text-[9px] cursor-pointer border transition-all ${
                                      u.isSuspended 
                                        ? "bg-emerald-950/20 hover:bg-emerald-900/30 text-emerald-400 border-emerald-500/20" 
                                        : "bg-red-950/20 hover:bg-red-900/30 text-red-400 border-red-500/20"
                                    }`}
                                  >
                                    {u.isSuspended ? "تنشيط الحساب" : "تعليق العمل"}
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                  </div>
                )}

              </div>
            )}
          </section>
        </div>
      </main>

      {/* --- ADMIN APPRAISAL END TIME POPUP MODAL --- */}
      {showApproveModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in text-right">
          <div className="bg-card-bg border border-border-color rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-6 shadow-2xl">
            <div className="flex justify-between items-center pb-4 border-b border-border-color/60 flex-row-reverse">
              <h3 className="text-base font-black text-white">تحديد مواعيد مزاد السيارة 🔨</h3>
              <button onClick={() => setShowApproveModal(null)} className="text-text-gray hover:text-white font-bold text-sm cursor-pointer">إلغاء</button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-text-gray mb-1.5">تاريخ ووقت بدء المزايدة *</label>
                <input
                  type="datetime-local"
                  value={approveStartTime}
                  onChange={(e) => setApproveStartTime(e.target.value)}
                  className="w-full bg-background border border-border-color rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-primary text-right"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-text-gray mb-1.5">تاريخ ووقت انتهاء المزايدة *</label>
                <input
                  type="datetime-local"
                  value={approveEndTime}
                  onChange={(e) => setApproveEndTime(e.target.value)}
                  className="w-full bg-background border border-border-color rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-primary text-right"
                  required
                />
              </div>
            </div>

            <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 p-4 rounded-xl flex gap-2 items-center flex-row-reverse text-xs leading-relaxed">
              <AlertCircle className="shrink-0" size={16} />
              <p>سيقوم الخادم تلقائياً بجدولة إنهاء المزاد وقفل المزايدات بمجرد بلوغ تاريخ ووقت الانتهاء المحدد.</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleApproveCar}
                className="flex-1 bg-primary hover:bg-primary-hover text-background font-black py-3 rounded-xl text-xs transition-colors cursor-pointer"
              >
                تأكيد وطرح السيارة للعامة
              </button>
              <button
                onClick={() => setShowApproveModal(null)}
                className="flex-1 bg-slate-800 hover:bg-slate-750 text-white font-bold py-3 rounded-xl text-xs border border-border-color transition-colors cursor-pointer"
              >
                رجوع
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
