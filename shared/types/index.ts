export enum AuctionStatus {
  Created = 'CREATED',
  Active = 'ACTIVE',
  Paused = 'PAUSED',
  Ended = 'ENDED',
  PendingInspection = 'PENDING_INSPECTION',
}

export interface CarInspectionReport {
  id: string;
  carId: string;
  inspectorName: string;
  inspectionDate: Date | string;
  engineScore: number;
  transmissionScore: number;
  bodyworkScore: number;
  interiorScore: number;
  issues: string[];
  isApproved: boolean;
  notes?: string;
}

export class PlaceBidDTO {
  auctionId: string;
  userId: string;
  amount: number;
}

export interface AuctionDetailResponse {
  id: string;
  carDetails: {
    make: string;
    model: string;
    year: number;
    mileage: number;
    vin: string;
  };
  inspectionReport: CarInspectionReport;
  status: AuctionStatus;
  currentHighestBid: number;
  highestBidderId: string | null;
  startingPrice: number;
  reservePrice?: number;
  startDate: Date | string;
  endDate: Date | string;
  totalBids: number;
}
