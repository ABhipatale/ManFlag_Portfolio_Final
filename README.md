# ManFlag Fitness — Gym Portfolio & Booking Website

A modern fitness gym portfolio website for **ManFlag Fitness** (Kusur / Karad, India), built to showcase gym programs, member transformations, founder story, client testimonials, and allow visitors to book a fitness consultation call or send a message.

---

## Project Structure (Simple Overview)

This repository has two main folders:

```text
ManFlag/
├── ManFlag_Rohit/      # Frontend (Website UI that users see & interact with)
└── Manflag_Backend/    # Backend (Server & API that saves contact and call bookings)
```

### 1. Frontend (`ManFlag_Rohit/`)
Built with **React**, **Vite**, **Tailwind CSS**, **GSAP** (animations), and **Lenis** (smooth scrolling).

- **Home (`/`)**: Hero showcase with interactive stacked gym cards & film reel, Origin & Mission section, Programs & Trainers (`Built to Transform`), animated `My Story` chapters with video, `Book Your Fitness Call` form, `Testimonials`, and an animated `Footer`.
- **About (`/about`)**: Gym story, stats, and philosophy.
- **Works (`/works`)**: Fitness programs and transformation highlights.
- **Gallery (`/Gallery`)**: Photo gallery of gym sessions and transformations.
- **Contact (`/contact`)**: Contact form to send inquiries.
- **Book a Call (`/BookCall`)**: Direct consultation booking form.

### 2. Backend (`Manflag_Backend/`)
Built with **Laravel 12** (PHP 8.2+). It handles form submissions and database/email notifications.

- `GET /api/health` — Checks if the API server is running.
- `POST /api/contact` — Saves contact form messages.
- `POST /api/book-call` — Saves "Book a Fitness Call" requests.

---

## How to Run Locally

### Step 1: Start the Backend (`Manflag_Backend`)
Make sure you have **PHP 8.2+** and **Composer** installed:

```bash
cd Manflag_Backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve
```
The backend API will run at `http://localhost:8000`.

### Step 2: Start the Frontend (`ManFlag_Rohit`)
Make sure you have **Node.js** installed:

```bash
cd ManFlag_Rohit
npm install
cp .env.example .env
npm run dev
```
The website will open at `http://localhost:5173` (or `5174`).

> **Note:** In `ManFlag_Rohit/.env`, `VITE_API_BASE_URL` tells the frontend where the backend API is running (defaults to `http://localhost:8000/api`).

---

## Deploying the Frontend to Vercel

1. Import this GitHub repository in **Vercel**.
2. Set **Root Directory** to `ManFlag_Rohit`.
3. Add environment variable `VITE_API_BASE_URL` pointing to your live backend URL (if hosted).
4. Click **Deploy** (Vercel automatically runs `npm run build` and serves `dist`).
