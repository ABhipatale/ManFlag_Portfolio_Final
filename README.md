# ManFlag Fitness — Gym Portfolio Website

A modern, static **Frontend-only** fitness portfolio website for **ManFlag Fitness** (Kusur / Karad, India), built with **React**, **Vite**, **Tailwind CSS**, **GSAP**, and **Lenis**.

---

## Project Structure

```text
ManFlag/
├── ManFlag_Rohit/      # Frontend website (React + Vite)
└── README.md           # Project guide
```

### Pages & Features (`ManFlag_Rohit/`)
- **Home (`/`)**: Hero showcase with interactive stacked gym cards & film reel, Origin & Mission section, Programs & Trainers (`Built to Transform`), animated `My Story` chapters with video, `Book Your Fitness Call` form, `Testimonials`, and an animated `Footer`.
- **About (`/about`)**: Gym story, stats, and philosophy.
- **Works (`/works`)**: Fitness programs and transformation highlights.
- **Gallery (`/Gallery`)**: Photo gallery of gym sessions and transformations.
- **Contact (`/contact`)**: Static contact form with instant client-side validation.
- **Book a Call (`/BookCall`)**: Static consultation booking form with instant confirmation.

---

## How to Run Locally

Make sure **Node.js** is installed, then run:

```bash
cd ManFlag_Rohit
npm install
npm run dev
```

The website will open locally (e.g., `http://localhost:5173`).

---

## Deploying to Vercel

1. Import this GitHub repository in **Vercel**.
2. Set **Root Directory** to `ManFlag_Rohit`.
3. Click **Deploy** — Vercel automatically runs `npm run build` and serves `dist`. No backend or environment variables are needed.
