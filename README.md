📅 Tikscheduling
===

A full-stack Social Media Scheduler for TikTok — schedule your posts in advance, manage your content calendar, and let the system auto-trigger at the right time.

Built with NestJS microservices, React TypeScript, and Docker.

---

📐 Architecture Overview
---

```
┌─────────────────────────────────────────────────────────┐
│                    Docker Compose                        │
│                                                         │
│  ┌──────────────┐        ┌──────────────────────────┐   │
│  │   React TS   │─REST──▶│     API Gateway          │   │
│  │   Frontend   │        │  (NestJS + JWT Auth)     │   │
│  │   (Port 3000)│        │  (Port 4000)             │   │
│  └──────────────┘        └────────────┬─────────────┘   │
│                                       │ TCP / Events     │
│                          ┌────────────▼─────────────┐   │
│                          │                          │   │
│              ┌───────────▼──────┐  ┌────────────────▼─┐ │
│              │  Post Service    │  │ Scheduler Service │ │
│              │  (Port 4001)     │  │ (Port 4002)       │ │
│              └───────┬──────────┘  └───────┬──────────┘ │
│                      │                     │            │
│              ┌───────▼──────┐     ┌────────▼───────┐   │
│              │  PostgreSQL  │     │     Redis       │   │
│              │  (Port 5433) │     │  (Port 6379)    │   │
│              └──────────────┘     └────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

---

🛠 Tech Stack
---

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18 + TypeScript + Vite |
| **API Gateway** | NestJS + Passport JWT |
| **Post Service** | NestJS + Prisma + PostgreSQL |
| **Scheduler Service** | NestJS + BullMQ + Redis |
| **Transport** | TCP (NestJS Microservices) |
| **ORM** | Prisma |
| **Database** | PostgreSQL |
| **Queue / Cache** | Redis + BullMQ |
| **Container** | Docker + Docker Compose |


---

📊 Database Schema
---

The PostgreSQL database (managed by Prisma in `post-service`) defines the following models:

#### User Model
Stores authorization accounts:
- `id` (Int, PK): Unique identifier.
- `email` (String): User email address (unique).
- `password` (String): Hashed password.
- `posts` (Post[]): Relation linking to user's scheduled posts.
- `createdAt` / `updatedAt` (DateTime).

#### Post Model
Stores scheduled TikTok posts:
- `id` (Int, PK): Unique identifier.
- `videoUrl` (String): URL of the TikTok video asset.
- `caption` (String): Post caption with hashtags.
- `scheduleAt` (DateTime): Targeted publishing time.
- `status` (Enum: `PENDING`, `SCHEDULED`, `PUBLISHED`, `FAILED`): The current state of the post.
- `jobId` (String, Optional): The BullMQ job ID associated with the task in Redis.
- `userId` (Int, FK): Links to the owner `User`.
- `createdAt` / `updatedAt` (DateTime).

---

🚀 How to Run with Docker
---

### Prerequisites
- **Docker** >= 24.x
- **Docker Compose** >= 2.x

### 1. Clone the repository
```bash
git clone https://github.com/[YOUR-USERNAME]/tikscheduling.git
cd tikscheduling
```

### 2. Set up environment variables
Copy the template to create your `.env` file:
```bash
cp .env.example .env
```

Default values in `.env`:
```env
# Database (Port 5433 is mapped to host to avoid conflicts with local Postgres on 5432)
DATABASE_URL=postgresql://postgres:password@localhost:5433/tikscheduling?schema=public

# JWT
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=7d

# Redis
REDIS_HOST=redis
REDIS_PORT=6379

# Ports
FRONTEND_PORT=3000
GATEWAY_PORT=4000
POST_SERVICE_PORT=4001
SCHEDULER_SERVICE_PORT=4002
```

### 3. Start all services
```bash
docker compose up --build
```

| Service | URL |
| :--- | :--- |
| **Frontend Dashboard** | [http://localhost:3000](http://localhost:3000) |
| **API Gateway** | [http://localhost:4000](http://localhost:4000) |
| **API Docs (Swagger)** | [http://localhost:4000/api](http://localhost:4000/api) |

### 4. Run Database Migrations
Once PostgreSQL is up and running in Docker, run the migrations from the host to set up the database tables:
```bash
npx prisma migrate dev --name init --schema=apps/post-service/src/prisma/schema.prisma
```

### 5. Stop services
```bash
docker compose down

# Stop and delete volumes (this will erase the database contents)
docker compose down -v
```

---

📁 Project Structure
---

```
.
├── apps/
│   ├── frontend/                # React TypeScript (Vite)
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── pages/           # Dashboard, Login, etc.
│   │   │   ├── hooks/
│   │   │   └── types/
│   │   └── Dockerfile
│   │
│   ├── api-gateway/             # NestJS API Gateway
│   │   ├── src/
│   │   │   ├── auth/            # JWT Auth
│   │   │   └── app.controller.ts# TCP Proxy endpoints
│   │   └── Dockerfile
│   │
│   ├── post-service/            # NestJS Microservice 1 (Posts DB)
│   │   ├── src/
│   │   │   └── prisma/          # Schema + migrations
│   │   └── Dockerfile
│   │
│   └── scheduler-service/       # NestJS Microservice 2 (Queues)
│       ├── src/
│       │   ├── task.processor.ts# BullMQ job processor
│       │   └── app.controller.ts# TCP Queue triggers
│       └── Dockerfile
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

🔌 API Endpoints
---

### Authentication
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| **POST** | `/auth/register` | สมัครสมาชิกบัญชีใหม่ |
| **POST** | `/auth/login` | เข้าสู่ระบบ (รับ JWT Access Token) |
| **GET** | `/auth/profile` | ดูข้อมูลผู้ใช้งานปัจจุบัน (ต้องใส่ Bearer JWT) |

### Posts (Routed via Gateway to Post Service)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| **GET** | `/posts` | ดูรายการโพสต์ทั้งหมดของตนเอง |
| **GET** | `/posts/:id` | ดูข้อมูลโพสต์ตาม ID |
| **POST** | `/posts` | สร้างโพสต์ใหม่พร้อมกำหนดเวลาโพสต์ |
| **PATCH** | `/posts/:id` | แก้ไขรายละเอียดโพสต์ |
| **DELETE** | `/posts/:id` | ลบโพสต์ออกจากระบบ |

### Scheduler (Routed via Gateway to Scheduler Service)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| **POST** | `/scheduler/schedule` | นำโพสต์เข้าคิว BullMQ เพื่อประมวลผลตามเวลา |
| **DELETE** | `/scheduler/cancel/:jobId` | ยกเลิกคิวการโพสต์จาก jobId |
| **GET** | `/scheduler/status/:jobId` | ดูสถานะงานโพสต์ในคิว |

---

🏗 Design Decisions
---

1. **แยก Post Service และ Scheduler Service**
   Post Service ทำหน้าที่เก็บข้อมูลโพสต์ใน PostgreSQL เพียงอย่างเดียว ส่วน Scheduler Service ทำหน้าที่จัดการคิวและ Timing แยกกัน เพื่อให้ทั้งสอง Service สามารถ Scale และ Deploy ได้อิสระจากกัน หาก Redis คิวมีปัญหาก็จะไม่กระทบข้อมูลโพสต์หลัก
2. **BullMQ + Redis สำหรับ Scheduling**
   เลือกใช้ BullMQ เนื่องจากรองรับ Delayed Jobs (ดีเลย์คิวงาน) ได้โดยตรง ทำให้ระบบสามารถสั่งรันโพสต์วิดีโอตามเวลาที่ตั้งไว้ล่วงหน้าได้อย่างมีประสิทธิภาพและแม่นยำสูง
3. **API Gateway เป็น Single Entry Point**
   ฝั่ง Frontend ติดต่อผ่าน API Gateway เพียงจุดเดียว โดยที่ Gateway จะทำการตรวจสอบความถูกต้องของสิทธิ์ (JWT verification) และเช็คสิทธิ์ใช้งานก่อนส่งต่อไปยัง Microservices ด้านหลัง ช่วยให้สถาปัตยกรรมมีความปลอดภัยและขยายระบบได้ง่าย

---

🧪 Running Tests
---

```bash
# รัน Unit tests
cd apps/post-service
npm run test

# รัน E2E tests
npm run test:e2e

# ตรวจสอบโค้ดครอบคลุม (Coverage)
npm run test:cov
```

---

👤 Author
---
- **Name:** [YOUR NAME]
- **GitHub:** [@YOUR-USERNAME](https://github.com/YOUR-USERNAME)