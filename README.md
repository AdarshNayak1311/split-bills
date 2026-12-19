# Split Bills

[jStack Full Stack Developer Internship · INT-03](https://github.com/AdarshNayak1311/split-bills)

Split Bills tracks expenses for small groups of friends. Sign in as a demo user, create a group, add a shared bill and record repayments as friends settle up.

## Live Demo

[Open Split Bills](https://split-bills-eight.vercel.app) · [Backend API](https://split-bills-api-b3vg.onrender.com) · [API health check](https://split-bills-api-b3vg.onrender.com/health)

Select a demo account on the login page or use `adarsh@example.com`, `muskan@example.com` or `pragya@example.com` with password `Demo@123`. These accounts are public. Use fictional expenses only. The first login may take about a minute while the free API wakes up.

Vercel serves React from `frontend`. Axios calls Express on Render in `backend`, which stores users, groups, expenses and settlements in MongoDB Atlas. See the [deployment instructions](DEPLOYMENT.md) for service settings, environment variables and verification steps.

## Running locally

Use Node.js 22.18 or newer in the Node 22 line, npm 10 or later, and a running MongoDB server. Local MongoDB on port 27017 works without Docker or an external account. Run commands from the repository root. On Windows, use `npm.cmd` if PowerShell blocks npm scripts.

```sh
git clone https://github.com/AdarshNayak1311/split-bills.git
cd split-bills
npm run setup
```

Skip the first two commands if you already have the project. Setup runs `npm ci` in the root, backend and frontend using their respective lockfiles.

For a fresh checkout, this cross-platform command creates missing environment files and generates a random local signing secret. It preserves existing files.

```sh
node -e "const fs=require('node:fs'); for(const dir of ['backend','frontend']) { const file=dir+'/.env'; if(!fs.existsSync(file)) fs.writeFileSync(file,fs.readFileSync(file+'.example','utf8').replace('replace_with_a_long_random_secret',require('node:crypto').randomBytes(32).toString('hex'))) }"
```

Alternatively, copy each `.env.example` to `.env` in the same folder and replace the backend signing secret yourself. Both environment files are ignored by Git.

| File | Variable | Local value or purpose |
| --- | --- | --- |
| backend/.env | PORT | 5000 |
| backend/.env | MONGODB_URI | mongodb://127.0.0.1:27017/split_bills |
| backend/.env | JWT_SECRET | Unique random value generated above |
| backend/.env | JWT_EXPIRES_IN | 1d |
| backend/.env | CLIENT_URL | http://localhost:5173 |
| frontend/.env | VITE_API_URL | http://localhost:5000 |

For local MongoDB, start the MongoDB service before seeding. For Atlas, use the cluster’s driver connection URI in `backend/.env`, include the database name, URL-encode special characters in credentials, grant the database user read/write access and allow your current IP. Keep credentials out of the frontend. Vite exposes `VITE_*` values to browsers.

```sh
npm run seed
npm run dev
```

Open [Split Bills](http://localhost:5173). The [health endpoint](http://localhost:5000/health) checks the API process. Stop both servers with Ctrl+C. If ports change, keep the client origin and API URL in sync and restart both processes.

| Command | Purpose |
| --- | --- |
| `npm run dev --prefix backend` | Start Express with Node watch mode |
| `npm start --prefix backend` | Start Express without watch mode |
| `npm run dev --prefix frontend` | Start Vite |
| `npm run build` | Create the frontend production bundle in `frontend/dist` |
| `npm test` | Run finance and currency unit tests without a database |
| `npm run test:api` | Run HTTP integration tests against MongoDB |

The API tests start Express on a free loopback port and use a random `split_bills_test_…` database. They ignore the application's `MONGODB_URI`, default to local MongoDB on port 27017 and drop only the generated test database in teardown. To use a separate test server, export `TEST_MONGODB_URI` in your shell with permission to create and drop disposable databases. The tests use Node’s built-in test runner, strict assertions and fetch.

## Demo accounts

| Name | Email | Password |
| --- | --- | --- |
| Adarsh Nayak | adarsh@example.com | Demo@123 |
| Muskan Sharma | muskan@example.com | Demo@123 |
| Pragya Gupta | pragya@example.com | Demo@123 |

The seed script upserts these three fictional accounts by unique email, hashing each password with bcryptjs. Repeating it resets the demo names and passwords while preserving IDs, groups and transaction history. The login page can fill both fields with one click.

**Try a complete example.** Sign in as Adarsh and create Goa Trip with Muskan and Pragya. Add Dinner for ₹900.00 paid by Adarsh. Adarsh should receive ₹600.00. Each friend owes ₹300.00. Record one suggestion, check the remaining balance and record the second. Everyone should now be settled.

## Coverage

| Area | Implementation |
| --- | --- |
| Authentication | Login only, expiring JWT, protected routes, logout and invalid session handling |
| Groups | Member directory, automatic creator membership, deduplication, membership checks and private lists |
| Expenses | Member payer selection, equal shares, newest-first history, share breakdown, total and signed balances |
| Feedback | Loading indicators, disabled submissions, success and error messages, retry controls and empty states |
| Bonus 1 | Full or partial payments, debt and credit limits, payment history |
| Bonus 2 | Deterministic suggestions and a prefilled payment dialog |
| Bonus 3 | Financial unit tests and HTTP integration tests |
| Bonus 4 | Responsive cards, keyboard-accessible native dialogs and mobile forms |

## Code map and request flow

```text
backend/
  src/
    config/       MongoDB connection
    models/       User, Group, Expense and Settlement schemas
    middleware/   JWT and group access checks
    routes/       Group endpoints and per-group write guard
    controllers/  Login, user directory and group operations
    services/     Pure finance functions
    scripts/      Demo account seed
    utils/        Request validation
    app.js        Express, CORS, routing and errors
    server.js     Database connection and HTTP startup
  tests/          Finance and API tests
frontend/
  src/
    main.jsx      React entry point
    App.jsx       React Router and session state
    api.js        Axios and Bearer token handling
    components/   Reusable forms, feedback, dialogs and data fetching
    pages/        Login, Groups and Details
    utils/        Decimal parsing and INR formatting
  tests/          Currency tests
package.json      Root setup, development, test and build scripts
```

React renders the form with Tailwind CSS and Lucide icons. The client converts a rupee string into paise, then Axios sends JSON with the JWT. Express verifies the token, loads the group and checks membership. The controller validates the payer and amount, calls the finance service and saves the expense using Mongoose. React reloads the group details. The API reads expenses and payments, computes balances and suggests transfers. React displays the result in rupees.

MongoDB fits this small ledger because one expense and its exact shares can be saved as one document. Separate expense and settlement collections keep group documents small. Mongoose supplies validation and references. Indexes support unique emails, member searches and group history ordered by creation date and ID.

## HTTP API

The default base URL is `http://localhost:5000`. Send JSON with `Content-Type: application/json`. All routes except login and health require `Authorization: Bearer <token>`. Replace example IDs with actual `_id` strings from login, users or groups.

| Method and path | Result |
| --- | --- |
| GET /health | 200 with `{"ok":true}` |
| POST /auth/login | 200 with `{token,user}`, including safe ID, name and email |
| GET /users | 200 with a list of `{_id,name}` |
| POST /groups | 201 with the created group and populated members |
| GET /groups | 200 with the signed-in user’s groups, members and timestamps |
| GET /groups/:id | 200 with `{group,expenses,balances,settlements,suggestions}` |
| POST /groups/:id/expenses | 201 with the expense and stored shares |
| POST /groups/:id/settlements | 201 with the recorded payment |

**POST /auth/login**

```json
{"email":"adarsh@example.com","password":"Demo@123"}
```

**POST /groups**

```json
{"name":"Goa Trip","memberIds":["muskanId","pragyaId"]}
```

Names are trimmed to 1–80 characters. At least two distinct existing users are required including the creator.

**POST /groups/:id/expenses**

```json
{"description":"Dinner","amount":90000,"paidBy":"adarshId"}
```

Descriptions are trimmed to 1–160 characters. Amounts must be integers from 100 through 10000000 paise. Any member can enter an expense paid by another member. The verified JWT determines who created the record.

**POST /groups/:id/settlements**

```json
{"fromUserId":"muskanId","toUserId":"adarshId","amount":30000}
```

Any member can record an external payment between two different group members. The amount must be positive whole paise and cannot exceed either the sender’s debt or the receiver’s credit. No money moves through the app.

Balances and shares use `{userId,amount}`. Positive balances mean money to receive, negative balances mean debt and zero means settled. Suggestions use the settlement request shape. Both histories are newest first.

Errors use `{"message":"Group not found."}` or another explanatory message. Status codes include 400 for invalid fields or malformed IDs, 401 for invalid credentials or authentication, 403 for non-members, 404 for missing groups, 409 for concurrent group writes and 500 for unexpected errors.

## Assessment questions

### 1. How do you split an amount that doesn't divide equally, and why must the shares add up exactly?

Use whole paise. Divide by the member count, round down and assign that base amount to everyone. Give one extra paise to each of the first few members until the remainder is gone. Group order is fixed at creation, with the creator first and remaining IDs in first-supplied order after deduplication.

₹100.00 is 10000 paise. Three members get 3334, 3333 and 3333 paise. If everyone received 3333, the recorded shares would be short by one paise. The payer’s credit would exceed the combined debts and the group could never fully settle. Saving exact shares also keeps past expenses reproducible. The frontend parses decimal digits directly, so values like ₹1.01 become 101 without multiplying floating-point rupees.

### 2. Do you store balances or calculate them from expenses each time? What is the trade-off?

Balances are calculated on each group detail request and before recording a payment. Start everyone at zero, credit the payer the full expense and subtract each stored share. For a payment, add the amount to the sender’s balance and subtract it from the receiver’s. Each operation nets to zero.

This gives one source of truth and avoids keeping a second set of totals in sync. Reading and summing the history costs more as the number of shares and repayments grows. For larger groups, consider paginated histories and reconciled balance snapshots.

Suggestions use copies of the balances in member order. Each debtor pays the smaller of their remaining debt and the current creditor’s outstanding credit. Move on as each side reaches zero. This settles the group deterministically without guaranteeing the fewest possible transfers.

## Scope and limitations

- Public demo accounts are for evaluation only. No registration, membership editing, deletion, unequal splits or payment gateway.
- JWTs persist in localStorage for simplicity. A script running through an XSS vulnerability could read the token. Logout clears the browser session and existing tokens expire after one day by default. A production version should consider HttpOnly cookies with CSRF protection, login throttling and token revocation.
- A per-group guard prevents overlapping expense and settlement writes in one Node process. Multiple API instances would need coordinated writes. After a network timeout, refresh history before retrying because the server may have saved the request.
- Each page loads the complete group history. Other members’ changes appear on refresh. The first members consistently absorb any extra paise.
- The UI uses browser routing. A static production host must route unknown frontend paths to `index.html` and use the configured API origin.
