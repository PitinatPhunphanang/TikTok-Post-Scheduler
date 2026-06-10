import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Controller()
export class AppController {
  constructor(
    @InjectQueue('tasks') private readonly tasksQueue: Queue,
  ) {}

  @MessagePattern({ cmd: 'health_check' })
  async healthCheck() {
    try {
      const client = await this.tasksQueue.client;
      const ping = await (client as any).ping();
      return { redis: ping === 'PONG' ? 'connected' : 'disconnected', time: new Date() };
    } catch (e: any) {
      return { redis: 'disconnected', error: e.message };
    }
  }

  @MessagePattern({ cmd: 'dispatch_job' })
  async dispatchJob(@Payload() data: any) {
    const { data: jobPayload, userId } = data;
    try {
      const job = await this.tasksQueue.add('process_task', {
        payload: jobPayload,
        userId,
        createdAt: new Date(),
      });
      return {
        success: true,
        jobId: job.id,
        name: job.name,
        message: 'Job successfully dispatched to BullMQ queue',
      };
    } catch (e: any) {
      return {
        success: false,
        error: e.message,
      };
    }
  }
}
