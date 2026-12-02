# Staff Form - Team Selection App

เว็บแอปพลิเคชันสำหรับจัดการเลือกทีมกิจกรรม แบบ First Come First Served (คนมาก่อนได้ก่อน)

## ✨ Features

- **ข้อมูลส่วนตัว**: กรอก ชื่อ นามสกุล ชื่อเล่น → บันทึกใน localStorage
- **เลือกทีม**: แสดงรายการทีมที่ยังไม่มีคนเลือก กดเลือกได้ทีมเดียว
- **ไม่สามารถแก้ไข**: เมื่อเลือกทีมแล้ว ไม่สามารถเปลี่ยนทีมได้
- **Server-side persistence**: ข้อมูลทีมเก็บใน Upstash Redis
- **Race condition protection**: ใช้ Lua script สำหรับ atomic team claiming
- **Dark mode support**: รองรับทั้ง Light และ Dark theme
- **Thai language**: รองรับภาษาไทยอย่างเต็มที่

## 🚀 Quick Start

### 1. Install dependencies

```bash
bun install
```

### 2. Configure Upstash Redis

1. สร้างบัญชีที่ [Upstash Console](https://console.upstash.com/redis)
2. สร้าง Redis database ใหม่
3. Copy `REST URL` และ `REST Token`
4. สร้างไฟล์ `.env.local`:

```env
UPSTASH_REDIS_REST_URL=https://your-project.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-token-here
```

### 3. Initialize teams in Redis

```bash
bun run init-teams
```

คำสั่งนี้จะอ่านข้อมูลทีมจาก `sample-teams.json` และสร้างใน Redis

### 4. Run development server

```bash
bun dev
```

เปิด [http://localhost:3000](http://localhost:3000)

## 📁 Project Structure

```
staff-form/
├── app/
│   ├── layout.tsx                 # Root layout with Thai font
│   ├── page.tsx                   # Home - User info form / redirect
│   ├── select/page.tsx            # Team selection page
│   ├── globals.css                # Tailwind v4 + custom styles
│   └── api/
│       ├── teams/route.ts         # GET: all teams with status
│       ├── teams/[teamId]/route.ts # POST: claim a team
│       └── teams/user/[userId]/route.ts # GET: user's selected team
├── components/
│   ├── ui/
│   │   ├── Button.tsx             # Reusable button component
│   │   ├── Input.tsx              # Form input with validation
│   │   └── Card.tsx               # Card layout components
│   ├── UserInfoForm.tsx           # Name/nickname form
│   ├── TeamCard.tsx               # Individual team display
│   ├── TeamGrid.tsx               # Grid of teams with status
│   └── SelectionComplete.tsx      # Success page after selection
├── lib/
│   ├── types.ts                   # TypeScript interfaces
│   ├── localStorage.ts            # User info persistence
│   └── redis.ts                   # Upstash Redis client + atomic ops
├── scripts/
│   └── init-teams.ts              # Initialize teams in Redis
├── sample-teams.json              # Sample team data
├── .env.example                   # Environment template
└── .env.local                     # Your local config (gitignored)
```

## 🔄 User Flow

1. **First visit** → Shows user info form (ชื่อ, นามสกุล, ชื่อเล่น)
2. **Submit form** → Saves to localStorage, generates UUID, redirects to `/select`
3. **Return visit** → Checks localStorage, skips form, goes directly to team selection
4. **Team selection** → Shows available teams (green badges) and taken teams (red badges)
5. **Click team** → Atomic claim via Redis Lua script
6. **Success** → Shows SelectionComplete page with team + user info
7. **Refresh/Revisit** → Shows SelectionComplete (selection is final)

## 🛡️ Race Condition Handling

ใช้ Lua script ใน Redis สำหรับ atomic check-and-set:

```lua
-- ตรวจสอบว่าทีมมีอยู่และยังไม่ถูกเลือก
-- ถ้าว่าง: set selectedBy + selectedAt แบบ atomic
-- ถ้าถูกเลือกแล้ว: return error
```

ป้องกันกรณีผู้ใช้ 2 คนกดเลือกทีมเดียวกันพร้อมกัน

## 🧪 Testing

### Manual testing checklist:

1. [ ] First visit shows form
2. [ ] Form validation works (required fields, min length)
3. [ ] Submit saves to localStorage and redirects
4. [ ] Return visit skips form
5. [ ] Available teams show "Select" button
6. [ ] Taken teams show "Taken" badge, no button
7. [ ] Click team → disables button, shows "Your Team"
8. [ ] Refresh page → selection persists
9. [ ] Two browsers → only one can claim same team
10. [ ] Already selected user sees SelectionComplete

## 📝 Customizing Teams

แก้ไข `sample-teams.json` แล้วรัน `bun run init-teams` อีกครั้ง

```json
[
  {
    "id": "unique-id",
    "name": "ชื่อทีม",
    "description": "คำอธิบาย (optional)",
    "capacity": 1
  }
]
```

## 🔧 Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4 (CSS-first)
- **Database**: Upstash Redis (REST API)
- **Runtime**: Bun
- **Fonts**: Geist Sans + Geist Mono (Thai support)

## 📦 Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project in Vercel
3. Add environment variables:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
4. Deploy

### Docker

```dockerfile
FROM oven/bun:1.4
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build
CMD ["bun", "start"]
```

## 📄 License

MIT