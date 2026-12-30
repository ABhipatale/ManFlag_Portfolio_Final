# Going live on Hostinger

The website (`manflagfitness.com`) and the shop's server (`api.manflagfitness.com`) are two uploads.
**Do the server first.** The website can also go live alone, without the shop.

## Before you start
In hPanel, download a backup of the current `public_html` (Files > Backups). To undo, put it back.

## 1. Shop server
1. **Database**: hPanel > Databases > create a MySQL database. Note its name, user and password.
2. **PHP**: hPanel > PHP Configuration > version **8.2 or newer**, with `pdo_mysql`, `mbstring`, `fileinfo`, `gd` on.
   Set `upload_max_filesize` to 8M and `post_max_size` to 40M or more.
3. **Subdomain**: create `api`, with custom folder `shop-server/public`.
   Then install its free SSL certificate (hPanel > Security > SSL), otherwise the shop cannot connect.
4. Upload `deploy/shop-server.zip` into `public_html/shop-server` and extract it there.
5. In that folder, copy `.env.production.example` to `.env` and fill in the three `DB_` values.
6. Open SSH (hPanel > Advanced > SSH Access) and run, one at a time:
   ```bash
   cd ~/domains/manflagfitness.com/public_html/shop-server
   php artisan key:generate --force
   php artisan migrate --force
   php artisan db:seed --force
   php artisan shop:admin YOUR-EMAIL
   php artisan storage:link
   php artisan config:cache
   php artisan route:cache
   ```
   `shop:admin` asks for your new password. If `storage:link` is refused: `ln -s ../storage/app/public public/storage`
7. **Check**
   - `https://api.manflagfitness.com/api/health` shows `"status":"ok"`
   - `https://manflagfitness.com/shop-server/.env` shows **403**. If you see text, stop and delete the folder.

## 2. Website
1. Upload `deploy/website-with-shop.zip` to `public_html` and extract it over the old files.
   Keep the `shop-server` folder. The zip has a hidden `.htaccess` file, which must be there.
2. hPanel > Performance > clear the cache.

Shop not ready yet? Use `deploy/website-only.zip` instead. It is the same website without shop, cart and admin.

## 3. Before you tell customers
1. Log in at `https://manflagfitness.com/admin`. Check Settings: address, phone, opening hours.
2. Add your real products. No sample products are included. Until then, keep the shop closed in Settings.
3. On your phone, order one item, confirm it, hand it over, then cancel it and record the refund.

## Later updates
Server: upload the new files (never replace `.env` or `storage`), then run
`php artisan migrate --force`, `php artisan config:cache`, `php artisan route:cache`.
After any change in `.env`, run `php artisan config:cache` again.

Website, in PowerShell inside `ManFlag_Rohit`:
```powershell
$env:VITE_API_BASE_URL="https://api.manflagfitness.com/api"; npm run build
```
Then upload everything inside `dist`. Without that address the shop is left out of the build.

Forgot the admin password: run `php artisan shop:admin YOUR-EMAIL` again.
