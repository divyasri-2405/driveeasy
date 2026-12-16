# DriveEasy – what was fixed / added

## Root causes of the booking errors
* `INSERT INTO bookings` wrote to `pickup_time` / `return_time` columns that do not exist → every booking failed.
* Car delete used an `is_deleted` column that did not exist → delete failed. (Column added; delete is a soft delete.)
* Two routes for `/user/booking/<id>/complete`; the first selected a non-existent `booking_type` column → "Completed" failed.
* Dates were sent as GMT text, so browsers showed times shifted by 5h30m.
* `MyBookings.jsx` was a broken stub (no component) – rewritten.
* `python-dotenv` was missing from `requirements.txt`.

## Features (all in `app.py` + React pages)
| Request | Where |
|---|---|
| Monthly limit: max **2 cars per calendar month**, same car only **once per month** (Swift twice ✗, Swift + Hyundai ✓, new month resets) | `check_booking_restrictions` |
| Pickup today (now or later) or any future time; past blocked. All times **Indian time (IST)** | `now_ist`, `validate_window`, DB session `+05:30` |
| Same IST time shown in receipt, My Bookings, History, Details, Admin, Driver, Update | `frontend/src/utils/datetime.js` |
| **Update booking** (dates/times, self-drive ⇄ with-driver, licence add/modify/remove, name) with all booking rules re-checked | `PUT /user/booking/<id>/update`, `EditBooking.jsx` |
| Profile update (name, phone, address) | `/user/profile`, `Profile.jsx` |
| Self-drive **must** give licence number (validated) | create + update |
| Self-drive **Completed** button for the customer | `MyBookings.jsx`, `BookingDetails.jsx` |
| Location-wise availability: car bookable only at its own location; location filter on Cars page | `check_pickup_location`, `Cars.jsx` |
| **No penalty** when returned on/before return time; late = per started day × daily rate × 1.5 (`LATE_PENALTY_MULTIPLIER`, `LATE_GRACE_MINUTES` env) | `compute_late_charges` |
| A driver cannot be assigned while on an unfinished trip; released on completion / cancel / switch to self-drive | `assign_driver`, `release_driver_if_idle` |
| Admin can delete cars; customers still see full booking + car details | soft delete `cars.is_deleted`, `/admin/customers/<id>`, `AdminUsers.jsx` |
| Structured one-page PDF invoice | `download_invoice` |

## Run
1. MySQL 8: run `database/DriveEasy_setup.sql` (safe on a new or existing DB; the app also adds missing columns on start).
2. Backend: `pip install -r requirements.txt`, copy `.env.example` → `.env`, then `python app.py` (port 5000).
3. Frontend: `cd frontend && npm install && npm run dev` (port 5173).
