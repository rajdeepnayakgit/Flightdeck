# Flightdeck

A browser-only, rule-based conversational flight planner and portfolio project by Rajdeep Nayak. Describe a trip in natural language, check the interpreted airport codes, dates and passenger details, and open a prefilled live search on Skyscanner. No account, API key or backend is required by Flightdeck.

## Example

![Flightdeck live-search example: Bhubaneswar to Delhi](docs/bbi-del-live-search.jpg)

The screenshot shows an illustrative trip request, not a booked flight.

## Features

- Live search is the default. It opens Skyscanner with the selected route, dates, adult count and cabin class; live fares and availability are shown by the provider, not Flightdeck.
- A separate **Demo fares** tab compares fictional sample itineraries. It explains recommended, lowest-price, fastest and nonstop-only rankings; sample prices and schedules are not real offers.
- One-way and round-trip planning, date and passenger validation, supported Indian and international airports, and a trip-review handoff.
- Responsive interface and manual entry for trips outside the parser's supported phrases.

## Run locally

Use any static HTTP server from the repository root, for example:

```sh
python -m http.server 8000
```

Open `http://localhost:8000/`. Select **Try Bhubaneswar to Delhi** to populate an example with a future date, or enter a trip such as `BBI to DEL next Friday for 2 adults`.

## Tests

With Node.js installed (no dependencies required):

```sh
node --test tests/model.test.mjs
```

The tests check route/date parsing, round trips, passenger validation, sample fare sorting and ranking, and the live search URL. They do not check real-time prices or availability.

## Technology and limits

Built with HTML, CSS and JavaScript ES modules. `model.mjs` contains deterministic parsing, validation, sample fare generation and URL construction; `app.mjs` connects that logic to the user interface. It is a rules-based prototype, not an LLM-powered agent. It does not retrieve airline inventory, issue tickets, take payments, or store personal booking information. Always confirm the actual price, baggage, and fare rules with the booking provider before booking.
