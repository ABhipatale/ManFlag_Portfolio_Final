/** Every photo on the public pages: [width, height, saved sizes]. Files are in public/media. */
const tall = [720, 1280, [480, 960]];
const big = (w, h) => [w, h, [480, 960, 1600]];
export const PHOTOS = {
  "founder": big(4000, 5568),
  "founder-flex": big(3653, 5166),
  "founder-focus": big(3918, 5757),
  "founder-portrait": big(3673, 5155),
  "floor": big(1376, 768),
  "coach": [896, 1200, [480, 960]],
  "gym-1": tall, "gym-3": tall, "gym-4": tall, "gym-5": tall, "gym-6": tall, "gym-7": tall,
  "gym-8": tall, "gym-9": tall, "gym-11": tall, "gym-13": tall, "gym-16": tall, "gym-18": tall,
  "change-1": [1200, 1600, [480, 960]],
  "change-2": [1192, 1600, [480, 960]],
  "change-3": tall,
  "change-4": [899, 1599, [480, 960]],
  "change-5": tall,
  "change-6": [899, 1599, [480, 960]],
  "change-7": tall,
  "change-8": tall,
};

export const photoSrc = (name, size = 960) => `/media/${name}-${size}.webp`;
/** The real pixel width is written next to each file, so phones pick the small one. */
export const photoSet = (name) => PHOTOS[name][2].map((s) => `${photoSrc(name, s)} ${Math.min(s, PHOTOS[name][0])}w`).join(", ");
