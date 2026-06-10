import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PrismaService } from './prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key';

@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @MessagePattern({ cmd: 'health_check' })
  async healthCheck() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { database: 'connected', time: new Date() };
    } catch (e: any) {
      return { database: 'disconnected', error: e.message, hint: 'Ensure database migration is run using npx prisma migrate' };
    }
  }

  @MessagePattern({ cmd: 'register' })
  async register(@Payload() data: any) {
    const { email, password } = data;
    if (!email || !password) {
      return { error: 'Bad Request', message: 'Email and password are required' };
    }

    try {
      const existingUser = await this.prisma.user.findUnique({
        where: { email },
      });
      if (existingUser) {
        return { error: 'Conflict', message: 'User already exists' };
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await this.prisma.user.create({
        data: {
          email,
          password: hashedPassword,
        },
      });

      return { id: user.id, email: user.email, message: 'User registered successfully' };
    } catch (e: any) {
      return { error: 'Internal Server Error', message: e.message };
    }
  }

  @MessagePattern({ cmd: 'login' })
  async login(@Payload() data: any) {
    const { email, password } = data;
    if (!email || !password) {
      return { error: 'Bad Request', message: 'Email and password are required' };
    }

    try {
      const user = await this.prisma.user.findUnique({
        where: { email },
      });
      if (!user) {
        return { error: 'Unauthorized', message: 'Invalid credentials' };
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return { error: 'Unauthorized', message: 'Invalid credentials' };
      }

      const token = jwt.sign(
        { id: user.id, email: user.email },
        JWT_SECRET,
        { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as any }
      );

      return { access_token: token, id: user.id, email: user.email };
    } catch (e: any) {
      return { error: 'Internal Server Error', message: e.message };
    }
  }

  @MessagePattern({ cmd: 'verify_token' })
  async verifyToken(@Payload() data: { token: string }) {
    const { token } = data;
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      const user = await this.prisma.user.findUnique({
        where: { id: decoded.id },
      });
      if (!user) {
        return { error: 'Unauthorized', message: 'User no longer exists' };
      }
      return { id: user.id, email: user.email };
    } catch (e: any) {
      return { error: 'Unauthorized', message: 'Invalid or expired token' };
    }
  }
}
