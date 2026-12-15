import React from "react";
import AuctionDetailsClient from "./AuctionDetailsClient";

const API_URL = "http://localhost:3000";
const SITE_URL = "http://localhost:3001";

interface PageProps {
  params: Promise<{ id: string }> | { id: string };
}

// Next.js dynamic metadata generation (SEO / Open Graph)
export async function generateMetadata({ params }: PageProps) {
  const resolvedParams = await params;
  const { id } = resolvedParams;

  try {
    const res = await fetch(`${API_URL}/cars/${id}`, { cache: "no-store" });
    if (!res.ok) throw new Error("Car not found");
    const car = await res.json();

    // Fetch highest bid
    const bidRes = await fetch(`${API_URL}/bids/highest/${id}`, { cache: "no-store" });
    let highestBid = car.startingPrice;
    if (bidRes.ok) {
      const bidData = await bidRes.json();
      highestBid = Math.max(car.startingPrice, bidData.amount || 0);
    }

    const title = `مزاد حامي: ${car.make} ${car.model} (${car.year}) | سوم`;
    const description = `السعر الحالي: $${highestBid.toLocaleString()} - الموقع: ${car.location || "سوريا"}. شارك في المزاد الحي الآن!`;
    const imageUrl = car.images && car.images[0]
      ? car.images[0].startsWith("http")
        ? car.images[0]
        : `${API_URL}${car.images[0]}`
      : "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?q=80&w=1000&auto=format&fit=crop";

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: `${SITE_URL}/auctions/${id}`,
        siteName: "منصة سوم للمزادات",
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: `${car.make} ${car.model}`,
          },
        ],
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [imageUrl],
      },
    };
  } catch (err) {
    return {
      title: "تفاصيل المزاد الحي | منصة سوم",
      description: "تصفح تفاصيل المزاد الحي للسيارة وشارك بالمزايدة حياً على سوم.",
    };
  }
}

export default async function AuctionDetailsPage({ params }: PageProps) {
  // Await the params to support Next.js 15+ async params
  const resolvedParams = await params;
  return <AuctionDetailsClient />;
}
