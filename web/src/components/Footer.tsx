import React from "react";
import Link from "next/link";

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#0B0D12] border-t border-border-color/60 text-text-gray pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 text-right">
          {/* Brand Info */}
          <div className="md:col-span-2">
            <Link href="/" className="flex flex-col items-start select-none mb-6">
              <span className="text-primary text-3xl font-extrabold tracking-wide drop-shadow-[0_0_8px_rgba(234,179,8,0.2)]">
                سوم
              </span>
              <span className="text-white text-xs tracking-[0.25em] font-semibold -mt-1">
                SOOM
              </span>
            </Link>
            <p className="text-sm leading-relaxed max-w-sm">
              منصة سووم للسيارات المعتمدة هي المنصة الإلكترونية الرائدة والأولى في سوريا للمزادات الحية الحقيقية والشراء الفوري المباشر من أعرق المعارض الموثقة. نسعى لتوفير بيئة تجارية آمنة وشفافة بالكامل.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-bold text-base mb-6 border-r-2 border-primary pr-3">
              روابط سريعة
            </h3>
            <ul className="space-y-4 text-sm font-semibold">
              <li>
                <Link href="/" className="hover:text-primary transition-colors duration-200">
                  الرئيسية
                </Link>
              </li>
              <li>
                <Link href="/auctions" className="hover:text-primary transition-colors duration-200">
                  المزادات الحية
                </Link>
              </li>
              <li>
                <Link href="/showrooms" className="hover:text-primary transition-colors duration-200">
                  المعارض المعتمدة
                </Link>
              </li>
              <li>
                <Link href="/add-car" className="hover:text-primary transition-colors duration-200">
                  أضف سيارة للبيع
                </Link>
              </li>
            </ul>
          </div>

          {/* Core Categories */}
          <div>
            <h3 className="text-white font-bold text-base mb-6 border-r-2 border-primary pr-3">
              غرض الاستخدام
            </h3>
            <ul className="space-y-4 text-sm">
              <li>
                <span className="hover:text-primary cursor-pointer transition-colors duration-200">
                  سيارات اقتصادية وموفرة
                </span>
              </li>
              <li>
                <span className="hover:text-primary cursor-pointer transition-colors duration-200">
                  سيارات عائلية واسعة
                </span>
              </li>
              <li>
                <span className="hover:text-primary cursor-pointer transition-colors duration-200">
                  سيارات فاخرة وفارهة
                </span>
              </li>
              <li>
                <span className="hover:text-primary cursor-pointer transition-colors duration-200">
                  سيارات عملية للمهام الشاقة
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Lower Divider */}
        <div className="h-[1px] bg-slate-800/80 my-12" />

        {/* Bottom copyright block */}
        <div className="flex flex-col sm:flex-row-reverse sm:justify-between sm:items-center text-xs text-text-muted">
          <p className="mb-4 sm:mb-0">
            جميع الحقوق محفوظة لمنصة سووم © {new Date().getFullYear()}
          </p>
          <div className="flex space-x-reverse space-x-6">
            <span className="hover:text-text-gray cursor-pointer transition-colors">
              شروط الاستخدام
            </span>
            <span className="hover:text-text-gray cursor-pointer transition-colors">
              سياسة الخصوصية والأمان
            </span>
            <span className="hover:text-text-gray cursor-pointer transition-colors">
              الدعم الفني والشكاوى
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
