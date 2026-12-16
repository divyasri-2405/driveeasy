# Drive Easy — deployment-ready project

This keeps the Drive Easy car-rental frontend and Flask API, reorganized into the same split frontend/backend style as the reference ecommerce project.

## Project layout

- `frontend/` — React + Vite application; deploy this folder to Vercel.
- `app.py` — Flask API; deploy this as a persistent Python web service (Render is documented below).
- `database/schema.sql` — MySQL schema based on the supplied `driveeasy037` design.
- `requirements.txt`, `Procfile` — Python service dependencies and startup command.

## Important hosting note

Vercel is suitable for the React/Vite frontend. This backend uses Flask, MySQL connections, OTP email, file uploads, and Razorpay. For a reliable same-day deployment, host the Flask API on Render (or another persistent Python host) and connect the Vercel frontend to it. A Vercel static frontend deployment alone does not host this Flask server or provide your MySQL database.

## 1. Create the MySQL database

1. Create a MySQL database/server with a cloud provider (for example, Aiven, Railway, or a managed MySQL host).
2. Open MySQL Workbench or the provider's SQL console.
3. Execute `database/schema.sql`.
4. Copy the database host, port, username, password, and database name.

The schema file is intentionally non-destructive: it does not drop your existing database or delete your data. If you already have tables, back them up and compare the schema before applying changes.

## 2. Deploy the Flask backend

1. Push this project to a GitHub repository.
2. In Render, create a **Web Service** from that repository.
3. Set the service root directory to the repository root.
4. Build command: `pip install -r requirements.txt`
5. Start command: `gunicorn app:app --workers 2 --threads 4 --timeout 120`
6. Add every variable from `.env.example` in the Render environment settings.
7. Set `FRONTEND_ORIGINS` to your exact Vercel URL, e.g. `https://your-project.vercel.app` (comma-separate preview/custom domains if needed).
8. Set `API_BASE_URL` to the public Render URL, without a trailing slash, and `FRONTEND_BASE_URL` to your Vercel URL.
9. Set `SESSION_COOKIE_SECURE=true` and `SESSION_COOKIE_SAMESITE=None` for cross-site Vercel-to-Render cookies over HTTPS.
10. Deploy and check `https://YOUR-BACKEND.onrender.com/` returns a successful status response.

**Uploads:** the API writes car images under `static/uploads`. Configure a persistent disk mounted at the app's `static/uploads` path on your backend host, or replace local uploads with object storage before relying on uploaded images in production. Ephemeral disks can lose images on redeploy.

## 3. Deploy the frontend to Vercel

1. Import the same GitHub repository into Vercel.
2. Set **Root Directory** to `frontend`.
3. Framework preset: Vite.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Add environment variable `VITE_API_URL=https://YOUR-BACKEND.onrender.com`.
7. Deploy. `frontend/vercel.json` includes the SPA rewrite for React Router routes.
8. Add the final Vercel URL to the backend's `FRONTEND_ORIGINS`, then redeploy the backend.

## 4. Run locally

Backend terminal (from project root):

```bash
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env  # Windows; on macOS/Linux use: cp .env.example .env
python app.py
```

Set local values in `.env` (Flask does not automatically load `.env`; export variables in your terminal or install/use python-dotenv). For the frontend create `frontend/.env` containing:

```env
VITE_API_URL=http://localhost:5000
```

Then:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal.

## 5. Required secrets and integrations

- Set a strong random `FLASK_SECRET_KEY` and a separate `TOKEN_SECRET_KEY`.
- Configure SMTP with a Google App Password using `SMTP_EMAIL` and `SMTP_APP_PASSWORD`.
- Configure Razorpay test keys first. Switch to live keys only after payment testing and Razorpay account activation.
- Never commit `.env` files or credentials to GitHub.
- Rotate any SMTP app password or API credentials that were ever committed in an earlier version of this project.

## 6. Admin registration codes

The schema creates `admin_registration_codes`. Add an admin registration code from your secured database console before enabling admin registration:

```sql
INSERT INTO admin_registration_codes (registration_code)
VALUES ('replace-with-a-long-random-one-time-code');
```

Do not publish this code in frontend source or commit it to Git.

## 7. Final smoke test

- Register a user and verify the OTP email.
- Log in and confirm refresh/session behavior.
- Add a car as admin and verify its image loads.
- Create a booking and test Razorpay in test mode.
- Assign a driver and update trip status.
- Generate an invoice.
- Test logout and protected routes.

This package is a deployment configuration and code cleanup, not a guarantee that external services are provisioned. MySQL, SMTP, Razorpay, and the hosting environment must be configured with your own credentials before production use.
