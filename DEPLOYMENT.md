# Deploying Split Bills

Vercel serves the React application. The browser sends authenticated requests directly to Render. Only the Express service connects to MongoDB Atlas. Use a dedicated database because anyone with the public demo credentials can read and change demo data.

## 1. Reserve the frontend origin

Use a Vercel Hobby project with the Vite preset and root directory `frontend`. Use `npm ci`, `npm run build` and output directory `dist`. There is no frontend start command. Copy the project's production HTTPS domain from Settings → Domains. Use the stable production origin without a trailing slash for Render's `CLIENT_URL`.

## 2. Prepare the database

1. In [Atlas](https://cloud.mongodb.com/), create a dedicated project and select a [Free M0 cluster](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/) near the Render region. Skip sample data and paid options.
2. Under Database Access, create a password-authenticated user with the `readWrite` role scoped to `split_bills`. Store the password privately.
3. Under Connect → Drivers, select Node.js. Use the SRV connection string with the database name `/split_bills` before the query string. URL-encode reserved characters in the username and password. Enter the completed URI only in Render.

## 3. Deploy Express

1. In [Render](https://dashboard.render.com/), select New → Blueprint, connect the GitHub repository, select `main` and use the root `render.yaml`. Check that the plan is Free before applying.
2. Enter `MONGODB_URI` privately. The Blueprint generates `JWT_SECRET`, sets `JWT_EXPIRES_IN=1d`, `NODE_ENV=production`, `NODE_VERSION=22` and configures `CLIENT_URL`. Verify the frontend origin matches your project. Render supplies `PORT`.
3. The Node service uses root `backend`, build command `npm ci`, start command `npm run seed && npm start` and health path `/health`. Production seeding inserts missing accounts and keeps existing names, passwords and transaction records.
4. As soon as the service exists, copy all ranges from [Connect → Outbound](https://render.com/docs/outbound-ip-addresses). Add those CIDRs to the Atlas project IP access list. Avoid allowing all IP addresses. If the initial deploy failed while access was pending, redeploy the latest commit.
5. Open the service's HTTPS URL with `/health` appended. Expect HTTP 200 and `{"ok":true}`. [Free Render services](https://render.com/docs/free) can take about a minute to wake after inactivity.

## 4. Publish the frontend

Set `VITE_API_URL` in Vercel's Production environment to the Render HTTPS origin without a trailing slash or path. Never put database or signing credentials in Vite variables. Deploy again after changing the URL. With the CLI linked to the repository root, run `vercel --prod` there. The rewrite in `frontend/vercel.json` serves React Router routes on direct navigation.

## 5. Check the public deployment

Use a private browser window. Sign in with each account from the README. Create a three-member group, add ₹100.00 paid by the creator and check shares of ₹33.34, ₹33.33 and ₹33.33. Record both suggested payments. Refresh the nested group URL and verify the zero balances and two payments remain. Check another member's view and confirm the records in Atlas. Test at phone, tablet and desktop widths. Check the browser network panel for successful preflights and the exact production origin on API responses.
