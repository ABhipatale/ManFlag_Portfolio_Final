# ManFlag Fitness — Gym Portfolio Website

The website, shop and admin panel of **ManFlag Fitness** (Kusur / Karad, India), built with **React**, **Vite** and **Tailwind CSS**. The shop's server uses **Laravel** and **MySQL**.

---

## Project Structure

```text
ManFlag/
├── ManFlag_Rohit/      # Website, shop and admin screens (React + Vite)
├── Manflag_Backend/    # Shop server and database (Laravel)
├── DEPLOY.md           # How to go live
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

To use the shop and admin locally, also start the server:

```bash
cd Manflag_Backend
composer install
php artisan migrate --seed
php artisan serve --port=8001
```

---

## Going Live

The live website runs on Hostinger. Follow [DEPLOY.md](DEPLOY.md).
