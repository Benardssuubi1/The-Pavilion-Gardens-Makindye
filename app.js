const $ = (selector) => document.querySelector(selector);
document
  .querySelectorAll(".menu-toggle")
  .forEach((button) =>
    button.addEventListener("click", () =>
      $(".site-header nav")?.classList.toggle("open"),
    ),
  );

const grid = $("#calendar-grid");
let refreshCalendar = () => {};
let clearCalendarSelection = () => {};
if (grid) {
  const monthLabel = $("#month-label"),
    feedback = $("#calendar-feedback"),
    dateField = $("#selected-date");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let shown = new Date(today.getFullYear(), today.getMonth(), 1),
    reserved = {},
    selected = "";
  const monthKey = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const render = async () => {
    monthLabel.textContent = shown.toLocaleDateString("en", {
      month: "long",
      year: "numeric",
    });
    grid.innerHTML = "";
    ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].forEach((name) => {
      const el = document.createElement("div");
      el.className = "calendar-day-label";
      el.textContent = name;
      grid.append(el);
    });
    let bookings = [];
    try {
      const response = await fetch(`/api/bookings?month=${monthKey(shown)}`);
      if (response.ok) bookings = (await response.json()).bookings || [];
    } catch {}
    reserved = Object.fromEntries(bookings.map((b) => [b.event_date, b]));
    const first = new Date(shown.getFullYear(), shown.getMonth(), 1).getDay(),
      count = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
    for (let i = 0; i < first; i++) {
      const empty = document.createElement("button");
      empty.className = "calendar-day empty";
      empty.disabled = true;
      grid.append(empty);
    }
    for (let day = 1; day <= count; day++) {
      const iso = `${monthKey(shown)}-${String(day).padStart(2, "0")}`,
        date = new Date(shown.getFullYear(), shown.getMonth(), day),
        btn = document.createElement("button");
      btn.className = "calendar-day";
      btn.textContent = day;
      if (date < today) {
        btn.classList.add("past");
        btn.disabled = true;
      } else if (reserved[iso]) {
        btn.classList.add("booked");
        btn.disabled = true;
        btn.title = "Reserved";
      } else {
        btn.title = "Available";
        btn.addEventListener("click", () => {
          selected = iso;
          dateField.value = iso;
          feedback.textContent = `${date.toLocaleDateString("en", { weekday: "short", year: "numeric", month: "short", day: "numeric" })} selected`;
          grid
            .querySelectorAll(".selected")
            .forEach((x) => x.classList.remove("selected"));
          btn.classList.add("selected");
        });
      }
      if (iso === selected) btn.classList.add("selected");
      grid.append(btn);
    }
  };
  refreshCalendar = render;
  clearCalendarSelection = () => {
    selected = "";
    dateField.value = "";
    feedback.textContent = "";
  };
  $("#prev-month").addEventListener("click", () => {
    shown = new Date(shown.getFullYear(), shown.getMonth() - 1, 1);
    render();
  });
  $("#next-month").addEventListener("click", () => {
    shown = new Date(shown.getFullYear(), shown.getMonth() + 1, 1);
    render();
  });
  render();
}

const bookingForm = $("#booking-form");
if (bookingForm) {
  const requestedSpace = new URLSearchParams(location.search).get("space");
  if (requestedSpace && bookingForm.elements.space) {
    bookingForm.elements.space.value = requestedSpace;
    $("#reserve")?.scrollIntoView({ behavior: "smooth" });
  }
  bookingForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = $("#booking-message"),
      data = Object.fromEntries(new FormData(bookingForm));
    if (!data.event_date) {
      message.textContent = "Choose an available date on the calendar first.";
      return;
    }
    message.textContent = "Saving your reservation…";
    try {
      const response = await fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }),
        result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "We could not save that booking.");
      message.innerHTML = `Date reserved. Your reference is <strong>${result.id}</strong>. <a href="payments.html?booking_id=${result.id}">Continue to payments ↗</a>`;
      bookingForm.reset();
      clearCalendarSelection();
      await refreshCalendar();
    } catch (error) {
      message.textContent = error.message;
    }
  });
}

const paymentForm = $("#payment-form");
if (paymentForm) {
  const params = new URLSearchParams(location.search);
  if (params.has("booking_id"))
    $("#booking-id").value = params.get("booking_id");
  paymentForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const result = $("#payment-result"),
      id = $("#booking-id").value.trim();
    result.textContent = "Looking up your reservation…";
    try {
      const response = await fetch(
          `/api/payment?booking_id=${encodeURIComponent(id)}`,
        ),
        data = await response.json();
      if (!response.ok) throw new Error(data.error || "Booking not found");
      const b = data.booking;
      $("#payment-status").textContent =
        b.payment_status === "paid" ? "PAID" : "RESERVED";
      result.innerHTML = `<strong>Reservation #${b.id}</strong><dl><dt>Event date</dt><dd>${new Date(`${b.event_date}T00:00:00`).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" })}</dd><dt>Occasion</dt><dd>${b.event_type}</dd><dt>Guests</dt><dd>${b.guests}</dd><dt>Payment</dt><dd>${b.payment_status}</dd></dl><button class="button" id="checkout-button" type="button">Continue to payment <span>↗</span></button>`;
      $("#checkout-button").addEventListener("click", async () => {
        try {
          const r = await fetch("/api/payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ booking_id: b.id }),
            }),
            payload = await r.json();
          if (r.status === 501)
            result.insertAdjacentHTML(
              "beforeend",
              `<p class="fine-print">${payload.message}</p>`,
            );
          else if (!r.ok)
            throw new Error(payload.error || "Payment could not be started.");
        } catch (e) {
          result.insertAdjacentHTML(
            "beforeend",
            `<p class="fine-print">${e.message}</p>`,
          );
        }
      });
    } catch (error) {
      $("#payment-status").textContent = "NOT FOUND";
      result.textContent = error.message;
    }
  });
}
