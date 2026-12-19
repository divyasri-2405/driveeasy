# Drive Easy — deployment-ready project

This keeps the Drive Easy car-rental frontend and Flask API, organized into a split frontend/backend structure.

## Project layout

- `frontend/` — React + Vite application; deploy this folder to Render as a Static Site.
- `app.py` — Flask API; deploy this as a Render Web Service.
- `database/schema.sql` — MySQL database schema.
- `requirements.txt`, `Procfile` — Python service dependencies and startup command.

## Important hosting note

Render hosts both the React/Vite frontend and Flask backend separately.

- Frontend: Render Static Site.
- Backend: Render Web Service.
- Database: MySQL hosted by a cloud database provider such as Railway, Aiven, or another managed MySQL host.

A frontend Static Site does not host the Flask API or provide a MySQL database. Both the backend and database must be configured separately.

## 1. Create the MySQL database

1. Create a MySQL database/server with a cloud provider (for example, Aiven, Railway, or a managed MySQL host).
2. Open MySQL Workbench or the provider's SQL console.
3. Execute `database/schema.sql` for a new database.
4. For an existing database, back it up and apply the appropriate migration SQL file.
5. Copy the database host, port, username, password, and database name.

The schema file should be checked against your existing database before applying changes. Do not drop existing tables or delete booking, payment, or rental records.

## 2. Deploy the Flask backend on Render

1. Push this project to a GitHub repository.
2. Open the Render Dashboard.
3. Create a **New → Web Service** from your GitHub repository.
4. Select branch `main`.
5. Set the service root directory to the repository root.
6. Build command: `pip install -r requirements.txt`
7. Start command: `gunicorn app:app --workers 2 --threads 4 --timeout 120`
8. Add every required variable from `.env.example` in Render → Environment.
9. Set `FRONTEND_ORIGINS` to:

   `http://localhost:5173,https://driveeasy-frontend-7fa6.onrender.com`

10. Set `API_BASE_URL` to:

    `https://driveeasy-s0w9.onrender.com`

11. Set `FRONTEND_BASE_URL` to:

    `https://driveeasy-frontend-7fa6.onrender.com`

12. Set `SESSION_COOKIE_SECURE=true` and `SESSION_COOKIE_SAMESITE=None` for HTTPS frontend-to-backend communication.
13. Save the environment variables and deploy the backend.
14. Check that `https://driveeasy-s0w9.onrender.com/` returns a successful status response.

**Uploads:** The API writes car images under `static/uploads`. Configure a persistent disk mounted at the app's `static/uploads` path on Render, or replace local uploads with object storage before relying on uploaded images in production. Files on an ephemeral filesystem can be lost during redeployment or service replacement.

## 3. Deploy the frontend on Render

1. Open the Render Dashboard.
2. Select **New → Static Site**.
3. Connect the same GitHub repository.
4. Select branch `main`.
5. Set the project Root Directory to `frontend`.
6. Framework: Vite.
7. Build command: `npm install && npm run build`.
8. Publish directory: `dist`.
9. Add the environment variable:

   `VITE_API_URL=https://driveeasy-s0w9.onrender.com`

10. Click **Create Static Site** and wait for deployment to complete.
11. Your deployed frontend URL is:

    `https://driveeasy-frontend-7fa6.onrender.com`

12. Configure a rewrite rule for React Router if required:

    - Source: `/*`
    - Destination: `/index.html`
    - Action: `Rewrite`

13. If the frontend URL changes, update `FRONTEND_ORIGINS` and `FRONTEND_BASE_URL` in the backend environment settings and redeploy the backend.

## 4. Run locally

Backend terminal (from project root):

```bash
python -m venv .venv
# Windows:
.venv\\Scripts\\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env
# macOS/Linux: cp .env.example .env

python app.py
```

Configure your local database and other environment values in `.env`. Ensure the application loads these values using `python-dotenv` or your chosen environment-variable configuration.

For the frontend, create `frontend/.env` containing:

```env
VITE_API_URL=http://localhost:5000
```

Then run:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal.

## 5. Required secrets and integrations

- Set a strong random `FLASK_SECRET_KEY` and a separate `TOKEN_SECRET_KEY`.
- Configure SMTP with a Google App Password using `SMTP_EMAIL` and `SMTP_APP_PASSWORD`, or use a supported transactional email provider.
- Configure Razorpay test keys first. Switch to live keys only after payment testing and Razorpay account activation.
- Never commit `.env` files, database passwords, API keys, or credentials to GitHub.
- Rotate any SMTP app password or API credentials that were previously committed.
- Keep `VITE_API_URL` configured as a frontend environment variable in Render.

## 6. Admin registration codes

If your current project uses admin registration codes, add an admin registration code from your secured database console before enabling admin registration:

```sql
INSERT INTO admin_registration_codes (registration_code)
VALUES ('replace-with-a-long-random-one-time-code');
```

Do not publish this code in frontend source or commit it to Git.

If your updated project has removed the admin registration-code requirement, this step is not applicable. For production, restrict admin creation to controlled invitations or manual database provisioning.

## 7. Final smoke test

- Register a user and verify the OTP email.
- Log in and confirm refresh/session behavior.
- Add a car as admin and verify its image loads.
- Create a booking and test Razorpay in test mode.
- Verify self-drive driving licence validation.
- Verify pickup-location matching and monthly booking limits.
- Assign a driver and test driver cancellation.
- Confirm trip completion as the customer.
- Verify late-return penalty calculation.
- Generate an invoice.
- Test logout and protected routes.
- Verify the frontend communicates correctly with the deployed Flask backend.

## 8. Deployment URLs

- Frontend: `https://driveeasy-frontend-7fa6.onrender.com/`
- Backend: `https://driveeasy-s0w9.onrender.com/`
- GitHub: `https://github.com/divyasri-2405/driveeasy`

This package provides the deployment configuration and code structure. MySQL, SMTP, Razorpay, persistent file storage, and the Render hosting environment must be configured with your own credentials and settings before production use.