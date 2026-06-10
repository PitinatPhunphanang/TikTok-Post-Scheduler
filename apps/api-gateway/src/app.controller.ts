import { Controller, Get, Post, Body, Inject, Headers, HttpException, HttpStatus } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { timeout } from 'rxjs/operators';
import { firstValueFrom } from 'rxjs';

@Controller()
export class AppController {
  constructor(
    @Inject('POST_SERVICE') private readonly postClient: ClientProxy,
    @Inject('SCHEDULER_SERVICE') private readonly schedulerClient: ClientProxy,
  ) {}

  @Get()
  getHello() {
    return { status: 'ok', service: 'API Gateway' };
  }

  @Get('posts/status')
  async getPostStatus() {
    try {
      const res = await firstValueFrom(
        this.postClient.send({ cmd: 'health_check' }, {}).pipe(timeout(3000))
      );
      if (res && res.error) {
        return { status: 'error', message: 'Post Service connected but reporting DB issue', details: res };
      }
      return { status: 'ok', message: 'Post Service connected', details: res };
    } catch (err: any) {
      return { status: 'error', message: 'Post Service unreachable: ' + err.message };
    }
  }

  @Get('scheduler/status')
  async getSchedulerStatus() {
    try {
      const res = await firstValueFrom(
        this.schedulerClient.send({ cmd: 'health_check' }, {}).pipe(timeout(3000))
      );
      if (res && res.error) {
        return { status: 'error', message: 'Scheduler Service connected but reporting Redis issue', details: res };
      }
      return { status: 'ok', message: 'Scheduler Service connected', details: res };
    } catch (err: any) {
      return { status: 'error', message: 'Scheduler Service unreachable: ' + err.message };
    }
  }

  @Post('auth/register')
  async register(@Body() body: any) {
    try {
      const res = await firstValueFrom(
        this.postClient.send({ cmd: 'register' }, body).pipe(timeout(5000))
      );
      if (res && res.error) {
        const status = res.error === 'Conflict' ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST;
        throw new HttpException(res.message || res.error, status);
      }
      return res;
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      throw new HttpException(err.message || 'Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post('auth/login')
  async login(@Body() body: any) {
    try {
      const res = await firstValueFrom(
        this.postClient.send({ cmd: 'login' }, body).pipe(timeout(5000))
      );
      if (res && res.error) {
        const status = res.error === 'Unauthorized' ? HttpStatus.UNAUTHORIZED : HttpStatus.BAD_REQUEST;
        throw new HttpException(res.message || res.error, status);
      }
      return res;
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      throw new HttpException(err.message || 'Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Get('auth/profile')
  async getProfile(@Headers('authorization') authHeader: string) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new HttpException('Missing or invalid token', HttpStatus.UNAUTHORIZED);
    }
    const token = authHeader.split(' ')[1];
    try {
      const res = await firstValueFrom(
        this.postClient.send({ cmd: 'verify_token' }, { token }).pipe(timeout(5000))
      );
      if (res && res.error) {
        throw new HttpException(res.message || res.error, HttpStatus.UNAUTHORIZED);
      }
      return res;
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      throw new HttpException(err.message || 'Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post('scheduler/schedule')
  async dispatchJob(@Body() body: any, @Headers('authorization') authHeader: string) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new HttpException('Missing or invalid token', HttpStatus.UNAUTHORIZED);
    }
    const token = authHeader.split(' ')[1];
    try {
      const user = await firstValueFrom(
        this.postClient.send({ cmd: 'verify_token' }, { token }).pipe(timeout(3000))
      );
      if (!user || user.error) {
        throw new HttpException(user?.message || 'Invalid token', HttpStatus.UNAUTHORIZED);
      }
      
      const res = await firstValueFrom(
        this.schedulerClient.send({ cmd: 'dispatch_job' }, { ...body, userId: user.id }).pipe(timeout(3000))
      );
      if (res && res.error) {
        throw new HttpException(res.error, HttpStatus.BAD_REQUEST);
      }
      return res;
    } catch (e: any) {
      if (e instanceof HttpException) throw e;
      throw new HttpException(e.message || 'Failed to schedule job', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
