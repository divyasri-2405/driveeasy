DriveEasy — Render backend + Render frontend deployment
Updated features in this package
- Self-drive bookings require the customer's driving licence number.
- The customer (not the driver or admin) confirms trip completion.
- A customer can create at most two non-cancelled bookings for each pickup calendar month.
- A booking is accepted only when its pickup location exactly matches the car's registered service location.
- Late returns record a penalty: one car-rental day rate for each started 24-hour period after the scheduled return.
- Driver assignment checks both the driver's availability flag and active bookings.
- Driver profile editing is available through the driver profile page/API.
- Admin registration no longer asks for an admin registration code.
- Deleting a car is a soft delete (availability='unavailable'); booking/payment/rental records remain in the database as proof.
- DriveEasy logo and browser favicon use the project SVG logo.
Important database migration
Back up your MySQL database first.

For an existing database, run database/migration_features.sql once in MySQL Workbench or the MySQL CLI.

It adds car location, booking pickup location, self-drive licence, and late penalty fields, and removes the old admin registration-code column/table.

For a brand-new database, run database/schema.sql.

Then verify cars.location and the new bookings columns exist.

Existing cars receive the default location Vijayawada; edit each car in Admin → Cars and set its actual service location before accepting bookings.
Local development
1. Install Python 3.11+ and MySQL 8.
2. Create a virtual environment and install backend dependencies: pip install -r requirements.txt.
3. Copy .env.example to .env and fill in your MySQL, SMTP, Razorpay and secret values.
4. Run the SQL schema/migration.
5. Start Flask with python app.py (or the configured Flask entry point).
6. In frontend/, run npm install, create .env with VITE_API_URL=http://localhost:5000, then npm run dev.
Render backend
1. Create a Render Web Service using your GitHub repository.
2. Select branch main.
3. Set the Root Directory to the project root (or the backend directory if your backend is structured separately).
4. Set the build command to pip install -r requirements.txt.
5. Set the start command to gunicorn app:app.
6. Add the required environment variables in Render → Environment:
   - FLASK_SECRET_KEY
   - TOKEN_SECRET_KEY
   - DB_HOST
   - DB_PORT=3306
   - DB_USER
   - DB_PASSWORD
   - DB_NAME
   - FRONTEND_ORIGINS
   - FRONTEND_BASE_URL
   - SESSION_COOKIE_SECURE=true
   - SESSION_COOKIE_SAMESITE=None
   - RAZORPAY_KEY_ID
   - RAZORPAY_KEY_SECRET
   - SMTP variables.
7. Set FRONTEND_ORIGINS to:
   http://localhost:5173,https://driveeasy-frontend-7fa6.onrender.com
8. Set FRONTEND_BASE_URL to:
   https://driveeasy-frontend-7fa6.onrender.com
9. Save the environment variables and redeploy the backend.
10. Your backend URL is:
    https://driveeasy-s0w9.onrender.com
Render frontend
1. Open the Render Dashboard and select New → Static Site.
2. Connect the GitHub repository:
   https://github.com/divyasri-2405/driveeasy
3. Set the project Root Directory to frontend.
4. Framework: Vite.
5. Build command: npm install && npm run build.
6. Publish directory: dist.
7. Add the environment variable:
   - VITE_API_URL=https://driveeasy-s0w9.onrender.com
8. Deploy the frontend.
9. Your frontend URL is:
   https://driveeasy-frontend-7fa6.onrender.com
10. If your application uses React Router, add a rewrite rule:
    - Source: /*
    - Destination: /index.html
    - Action: Rewrite.
Security before production
- Never commit .env, database passwords, Razorpay secrets, SMTP app passwords or private keys.
- Use a strong random FLASK_SECRET_KEY and a separate TOKEN_SECRET_KEY.
- Rotate any previously exposed credentials.
- Public admin registration is open because the admin registration code was removed. For production, restrict admin creation to controlled invitations or manual database provisioning.
- Configure Razorpay live keys only after completing payment verification and webhook testing.
- Late-return penalties are recorded in bookings.late_penalty; this update does not automatically charge the customer's saved payment method. Collect the recorded amount using a separate payment flow or invoice before treating it as paid.
- For production car image storage, use persistent object storage such as Amazon S3. Render's local filesystem should not be treated as permanent storage.
Important business-rule notes
- Monthly cap is based on the booking pickup month and counts pending, confirmed and completed bookings; cancelled bookings do not count.
- Location matching is exact after trimming and case-folding. Use consistent city/location names in car setup and customer booking.
- Penalty is calculated when the customer clicks Mark Trip Completed. Each started 24-hour period late is charged at the car's daily rental rate.
- Car deletion is intentionally archival (soft delete). Do not run SQL DELETE against cars if you need historical proof.
Deployment testing
After deploying both services, test the following from the deployed frontend:
1. User registration and OTP verification.
2. User login and logout.
3. Admin login and registration.
4. Driver login and profile editing.
5. Car listing and car image uploads.
6. Self-drive booking with driving licence number.
7. Booking pickup-location validation.
8. Monthly booking limit.
9. Driver assignment and cancellation.
10. Customer trip completion.
11. Late-return penalty calculation.
12. Razorpay payment and payment verification.
13. Session cookies and authentication across the deployed frontend and backend.
Deployment URLs
- Frontend: https://driveeasy-frontend-7fa6.onrender.com/
- Backend: https://driveeasy-s0w9.onrender.com/