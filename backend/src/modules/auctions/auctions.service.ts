import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class AuctionsService {
  private readonly logger = new Logger(AuctionsService.name);

  constructor(
    @InjectQueue('auctions')
    private readonly auctionsQueue: Queue,
  ) {}

  async scheduleAuctionEnd(carId: string, delayMs: number): Promise<void> {
    this.logger.log(`Scheduling auction end for car ${carId} in ${delayMs / 1000}s`);
    
    // Add a job to the queue with a delay
    await this.auctionsQueue.add(
      'resolve-auction',
      { carId },
      { 
        delay: delayMs,
        jobId: `auction-end-${carId}`, // Override job if already exists for this car
        removeOnComplete: true,
        removeOnFail: true,
      }
    );
  }

  async endAuctionEarly(carId: string): Promise<void> {
    this.logger.log(`Forcing early end of auction for car ${carId} immediately`);
    
    // Remove the delayed job if exists
    try {
      const job = await this.auctionsQueue.getJob(`auction-end-${carId}`);
      if (job) {
        await job.remove();
        this.logger.log(`Removed delayed job for auction-end-${carId}`);
      }
    } catch (e: any) {
      this.logger.warn(`Failed to remove delayed job: ${e.message}`);
    }

    // Add a job to run immediately!
    await this.auctionsQueue.add(
      'resolve-auction',
      { carId },
      { 
        jobId: `auction-end-${carId}`, // Overwrite/re-run immediately
        removeOnComplete: true,
        removeOnFail: true,
      }
    );
  }
}
