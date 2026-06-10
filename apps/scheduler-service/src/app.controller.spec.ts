import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { getQueueToken } from '@nestjs/bullmq';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        {
          provide: getQueueToken('tasks'),
          useValue: {
            client: Promise.resolve({ ping: jest.fn().mockResolvedValue('PONG') }),
            add: jest.fn(),
          },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should be defined', () => {
      expect(appController).toBeDefined();
    });
  });
});
