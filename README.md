# Atlas Mobile & Tech — Physical Electronics E-Commerce Store (Web + Android)

A clean, modular online store for selling **physical smartphones, phone accessories, and consumer electronics** in Algeria across **Web (Next.js)** and **Android (React Native + Expo)**, powered by a shared **Node.js + TypeScript + Express + MongoDB** REST API.

> **Physical Goods Only**: No digital downloads, virtual credits, mobile recharges, wallets, or stored balances.

---

## Architecture

- **`shared/` (`@store/shared`)**: Pure TypeScript types, bilingual 58 Algerian Wilayas + 1,468 Communes dataset, `+213` / local Algerian phone validation, DZD formatting, and shared `StoreApiClient`.
- **`backend/`**: Express 5 + TypeScript + Mongoose REST API, JWT admin auth, Multer image upload, Zod validation, atomic stock reservation, Wilaya delivery fee config, and modular `PaymentProvider` (Cash on Delivery active; SATIM disabled by default until merchant approval).
- **`web/`**: Next.js 16 (App Router, Tailwind CSS) storefront with French (`LTR`) & Arabic (`RTL`), Shop filters, Cart stock validation, Checkout, Order Confirmation, 8 customizable Legal/Info pages, and minimal JWT-protected `/admin`.
- **`mobile/`**: Native React Native + Expo SDK 58 Android app (`expo-router`) connecting to the exact same backend, with bilingual FR/AR RTL support, searchable 58-Wilaya/Commune modals, checkout, local order notifications, and `atlasstore://` deep linking.
- **`deploy/`**: Production Dockerfiles, Docker Compose, and HTTPS Nginx reverse-proxy template.

---

## Local Development

### 1. Prerequisites
- Node.js 20+ (tested on Node 24.16)
- MongoDB running locally on `127.0.0.1:27017`

### 2. Build Shared Package & Seed Database
```bash
npm run build:shared
npm run seed
```
Default seeded admin credentials (override in `backend/.env`):
- Email: `admin@store.dz`
- Password: `ChangeMeNow123!`

### 3. Run Backend & Web Storefront
Terminal 1 (Backend on `http://localhost:4000`):
```bash
npm run dev:backend
```

Terminal 2 (Web Storefront on `http://localhost:3000`):
```bash
npm run dev:web
```

### 4. Run Android App (Expo)
Terminal 3:
```bash
cd mobile
npm run android
```
- On Android Emulator, `mobile/.env` uses `http://10.0.2.2:4000` to reach the backend.
- On a physical Android phone over Wi-Fi, set `EXPO_PUBLIC_API_URL=http://<YOUR_PC_LAN_IP>:4000` in `mobile/.env`.

---

## Before Production & SATIM Submission Checklist

1. **Customize Business & Legal Details**:
   - Update `backend/src/config/merchantDefaults.ts` (or update `StoreSettings` in MongoDB) with your genuine **Raison sociale, RC, NIF, NIS, ART, phone, WhatsApp, email, and address**.
   - Review and customize policies in `web/src/lib/legalContent.ts` and `mobile/app/legal/[slug].tsx`.
   - No registration numbers or guarantees have been fabricated.
2. **Security Secrets**:
   - Set a strong `JWT_SECRET` and change `ADMIN_PASSWORD` in `backend/.env`.
3. **SATIM Activation (Only When Approved)**:
   - Keep `SATIM_ENABLED=false` until SATIM has approved the merchant account and issued production credentials and the production API endpoint.
   - Configure `SATIM_ENABLED=true`, `SATIM_API_URL`, `SATIM_USERNAME`, `SATIM_PASSWORD`, `SATIM_RETURN_URL`, and `SATIM_FAIL_URL` in the VPS's private `deploy/.env`; set `SATIM_TERMINAL_ID` too if SATIM issued one. Use the HTTPS URLs `https://YOUR_DOMAIN/order/payment-return` and `https://YOUR_DOMAIN/order/payment-failed`.
   - Never commit or share SATIM credentials in chat. After changing the environment, recreate the backend container so it receives the new values.
4. **SSL & Deployment**:
   - Use `deploy/docker-compose.yml` with valid TLS certificates (`certbot`) so all storefront, API, and payment callbacks run over HTTPS.
   - The VPS installer detects an already-running host Nginx and routes only the selected site through `deploy/nginx-host.conf`; it backs up that site's current config and leaves other Nginx virtual hosts alone. If host Nginx is not active, it uses the standalone Docker Nginx profile and needs ports 80/443 free.
   - Build Android APK / AAB with EAS:
     ```bash
     cd mobile
     npx eas build --platform android --profile preview
     ```

## Public GitHub Repository & One-Run VPS Setup

Create an empty **public** GitHub repository named `ecommerce` under your account, then publish this folder:

```bash
git remote add origin https://github.com/NouNouDz/ecommerce.git
git push -u origin main
```

The root `.gitignore` excludes local environment files, dependencies, build output, and non-catalog uploads. Never force-add secrets or customer-uploaded files.

For a fresh Ubuntu/Debian VPS, point the domain's DNS record to the server, allow inbound ports 80 and 443, then run this once as root:

```bash
curl -fsSL https://raw.githubusercontent.com/NouNouDz/ecommerce/main/deploy/setup-vps.sh | sudo bash
```

The installer asks for the domain, certificate email, and admin login email; it installs Docker, obtains or reuses HTTPS certificates, generates secrets and an admin password, seeds the sample catalog, and starts the services. When an existing host Nginx site matches the selected domain, the installer asks before replacing that site's routing and saves a backup; unrelated virtual hosts are left untouched. Save the generated admin password when it is displayed. The app remains dependent on you replacing sample inventory and completing your genuine business/legal settings before taking orders. SATIM remains disabled until its credentials are configured.

To verify a VPS deployment, run:

```bash
cd /opt/ecommerce
sudo nginx -t
sudo docker compose --env-file deploy/.env -f deploy/docker-compose.yml ps
curl -I https://YOUR_DOMAIN
```

The generated `deploy/.env` is root-readable only, so run Compose with `sudo`.

To rebuild safely on low-RAM VPS hosts after `git pull` (configures 2 GB swap if absent and builds `backend` then `web` sequentially instead of in parallel):

```bash
cd /opt/ecommerce
sudo git pull --ff-only origin main
sudo bash deploy/rebuild.sh
```

---

## Verification Tests

Run the automated backend end-to-end API & checkout integration suite:
```bash
npm run test:backend
```
