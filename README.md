# LanceHub — Freelance Academy

**Learn. Build. Freelance.**

LanceHub is a learning platform for aspiring freelancers. Students take practical courses, complete quizzes and real assignments, and get career guidance from an AI Freelance Advisor. Instructors publish courses and use AI to draft assessments and grading feedback. Admins manage the whole platform from one dashboard.

---

## Features

### Public site
- Home page with an animated 3D course gallery, a live course counter, and light and dark mode
- Course catalog with filters, course details (curriculum, instructor, reviews), and learning paths from beginner to advanced
- Instructor directory and profiles
- "Become an Instructor" application

### Students
- Dashboard with progress, recent activity, and recommended courses
- Course player with lessons and progress tracking
- Quizzes and assignments, with results and instructor feedback
- **AI Freelance Advisor**: a chat for real freelancing questions (pricing, clients, proposals, negotiation), with saved conversation history
- Course purchases through Stripe Checkout, and purchase history
- Profile and settings

### Instructors
- Dashboard with enrollment trends, sales, and course performance
- Course and lesson management (draft and publish)
- Assessment management (quizzes and assignments)
- **AI Assessment Generator**: reads a lesson and drafts editable quizzes and assignments
- Submissions and grading, with **AI-assisted grade suggestions**. Suggestions are never released automatically; the instructor approves the final grade.
- Student list and reviews

### Admin
- Overview with platform statistics and interactive charts
- Students and instructors, including instructor application approval
- Courses, enrollments, payments, and reviews management

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router 7, Redux Toolkit, Axios, Recharts |
| Backend | Laravel 12 (PHP 8.2+), Laravel Sanctum (cookie-based SPA auth) |
| Database | MySQL |
| AI | Google Gemini API, called only from the Laravel server (the key never reaches the browser) |
| Payments | Stripe Checkout (test mode) |

---

## Project Structure

```
freelance-llms-/
├── backend/            Laravel API
│   ├── app/            Controllers, models, services (AI, Stripe)
│   ├── database/       Migrations and seeders
│   └── routes/         API routes (api.php loads each module's route file)
└── frontend/           React app
    └── src/
        ├── pages/      public, student, instructor, admin pages
        ├── components/ shared and role-specific components
        ├── services/   API calls
        ├── config/     navigation per role
        └── css/        design tokens and styles
```

---

## Getting Started

### Requirements
- PHP 8.2+ and Composer
- Node.js 20.19+ and npm
- MySQL

### 1. Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Create an empty MySQL database, then fill in `backend/.env` (see [Environment Variables](#environment-variables)). Then:

```bash
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

The API runs on `http://localhost:8000`. The seeder creates the admin account from `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

**Optional demo data:** import `backend/database/seeders/instructor_admin_demo.sql` into the database (for example with phpMyAdmin) to get sample instructors, courses, and enrollments.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs on `http://localhost:5173`. Vite proxies `/api`, `/sanctum`, and `/storage` to the Laravel server on port 8000, so no frontend `.env` is needed for local development.

---

## Environment Variables

Set these in `backend/.env`. Never commit `.env` or real keys.

| Variable | Purpose |
|---|---|
| `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | MySQL connection |
| `APP_URL` | Backend URL, e.g. `http://localhost:8000` |
| `FRONTEND_URL` | Frontend URL, e.g. `http://localhost:5173` |
| `SANCTUM_STATEFUL_DOMAINS` | Frontend host(s) allowed to use cookie auth, e.g. `localhost:5173` |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created by the seeder (password: 8+ characters) |
| `GEMINI_API_KEY` | Google Gemini API key for the AI features |
| `GEMINI_MODEL` | Optional. Gemini model name (defaults to `gemini-3.1-flash-lite`) |
| `GEMINI_TIMEOUT` | Optional. Request timeout in seconds (defaults to 30) |
| `STRIPE_SECRET` | Stripe **test** secret key for course checkout |
| `STRIPE_CURRENCY` | Optional. Checkout currency |

The AI features return a clear "unavailable" message if `GEMINI_API_KEY` is missing; the rest of the platform keeps working.

---

## Useful Commands

| Command | Where | What it does |
|---|---|---|
| `php artisan test` | `backend/` | Runs the backend test suite |
| `npm run dev` | `frontend/` | Starts the dev server |
| `npm run build` | `frontend/` | Builds for production |
| `npm run lint` | `frontend/` | Runs ESLint |

---

## User Roles

| Role | Sign-in page | Area |
|---|---|---|
| Student | `/login` | `/student` |
| Instructor | `/login` (after admin approval) | `/instructor` |
| Admin | `/admin/login` | `/admin/dashboard` |
