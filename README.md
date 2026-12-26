# PIXELFLOW

### Your Personal Productivity & Learning Tracker

PIXELFLOW is a retro-inspired productivity web application designed to help students organize their daily schedules, track learning progress, maintain consistency, and manage distractions.

website- https://pixelflow07.netlify.app/

It combines daily planning, task management, analytics, and focused study sessions in one simple dashboard.

---

## Features

### 1. Dashboard
- View daily productivity and task completion.
- Monitor overall progress.
- Get a quick overview of your daily goals.

### 2. Daily Plan
- Organize tasks according to your daily schedule.
- Mark tasks as completed or incomplete.
- Track progress across different learning categories.
- Maintain consistency with daily goals.

### 3. Analytics
- Visualize productivity through graphs.
- View task completion statistics.
- Analyze progress using pie charts.
- Identify productivity patterns.

### 4. Pomodoro Timer
- Use focused study sessions.
- Take breaks between sessions.
- Track completed focus sessions.
- Improve concentration and time management.

### 5. History
- Review previous daily plans.
- Track completed and pending tasks.
- Monitor productivity over time.

### 6. Distraction Tracker
- Record distractions during study sessions.
- Identify common interruptions.
- Become more aware of productivity obstacles.

### 7. Authentication
- Sign up and sign in using Supabase authentication.
- Access your planner across devices when cloud synchronization is configured.
- Continue using PIXELFLOW in local mode without signing in.

---

## Design Philosophy

PIXELFLOW uses an 80s-inspired terminal aesthetic combined with a soft-brutalist interface.

**Design characteristics:**
- Retro pixel-style typography.
- Pastel lavender, peach, mint, and purple color palette.
- Sharp edges and bold borders.
- Hard offset shadows.
- Subtle CRT-inspired scanline effects.
- Minimal and responsive interface.

The goal is to make productivity tracking simple, visually engaging, and distraction-free.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend interface |
| TypeScript | Type safety |
| Vite | Development and build tooling |
| Supabase | Authentication and cloud database |
| Netlify | Website hosting and deployment |
| GitHub | Version control and source code management |

*Adjust this list if the actual repository uses a different framework or library.*

---

## Getting Started

### Prerequisites
- Node.js and npm
- Git
- A Supabase account

### 1. Clone the Repository

```bash
git clone https://github.com/Ankita7706/Pixelflow.git
```

### 2. Navigate to the Project

```bash
cd Pixelflow
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env.local` file in the project root.

For a Vite project, add:

```env
VITE_SUPABASE_URL=your_sup
