import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

@Processor('tasks')
export class TaskProcessor extends WorkerHost {
  async process(job: Job<any, any, string>): Promise<any> {
    console.log(`Processing job ${job.id} with data:`, job.data);
    
    // Simulate background work
    await new Promise((resolve) => setTimeout(resolve, 2000));
    
    return {
      processed: true,
      message: 'Job processed successfully!',
      timestamp: new Date(),
      receivedData: job.data,
    };
  }
}
