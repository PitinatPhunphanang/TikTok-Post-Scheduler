import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'POST_SERVICE',
        transport: Transport.TCP,
        options: {
          host: process.env.POST_SERVICE_HOST || '127.0.0.1',
          port: Number(process.env.POST_SERVICE_PORT) || 4001,
        },
      },
      {
        name: 'SCHEDULER_SERVICE',
        transport: Transport.TCP,
        options: {
          host: process.env.SCHEDULER_SERVICE_HOST || '127.0.0.1',
          port: Number(process.env.SCHEDULER_SERVICE_PORT) || 4002,
        },
      },
    ]),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
