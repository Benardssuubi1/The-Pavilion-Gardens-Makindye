# The Pavillion Gardens

A small event venue website with a Python/SQLite reservation API.

## Run

Requires Python 3.9 or newer. From this folder run:

```powershell
python app.py
```

Then open <http://localhost:8000>. The SQLite database (`pavillion.db`) is created on first run.

## Deploy to Render

The repository includes a `render.yaml` Blueprint. Push this project to a GitHub or GitLab repository, choose **New → Blueprint** in Render, connect the repository, and apply the Blueprint. Set a strong `PAVILLION_ADMIN_PASSWORD` when prompted. Render provides `PORT`; the Blueprint sets the public bind address and database location.

The SQLite database is stored on a 1 GB persistent disk. Render requires a paid web service for persistent disks, and the disk pins this service to one instance. Without persistent storage, new bookings can disappear on a restart or deploy. Review Render's current [persistent disk behavior](https://render.com/docs/disks) and [pricing](https://render.com/pricing) before applying the Blueprint.

The deployment files do not connect Tender, supply the business email, or replace the displayed draft package prices with confirmed rates. Do that before treating the payment and package details as final for customers.

## Pages

- `index.html` — venue story and experiences
- `packages.html` — three venue spaces with draft UGX rates
- `contact.html` — WhatsApp and telephone contact details
- `calendar.html` — availability and first-come date reservations
- `payments.html` — reservation lookup and payment handoff page
- `admin.html` — calendar, reservations, invoices and receipts workspace

## API

- `GET /api/bookings?month=YYYY-MM` — reserved dates for the month
- `POST /api/bookings` — create a date reservation; SQLite's unique `event_date` constraint makes simultaneous requests first-come-first-served
- `GET /api/payment?booking_id=ID` — reservation lookup
- `POST /api/payment` — placeholder for Tender checkout integration
- `GET /api/admin/bookings` — staff reservation list
- `POST /api/admin/update` — issue invoices, record a payment or cancel a reservation

The payment endpoint deliberately does not collect card or mobile-money details. Connect it to your Tender merchant integration and mark bookings paid only after a verified provider callback/webhook. For production, run behind HTTPS and add authentication and server-side booking expiry/confirmation rules.

Set `PAVILLION_ADMIN_PASSWORD` before using the admin area. The server binds to localhost by default. The admin page creates printable invoice/receipt documents for staff. Package rates currently shown are draft estimates: Garden Lawn UGX 1,500,000, Pavilion Hall UGX 2,000,000, and Garden + Pavilion UGX 3,000,000. Update the `SPACE_PRICES` mapping in `app.py` and the package cards in `packages.html` after confirming the price list. The contact email address still needs to be supplied.
