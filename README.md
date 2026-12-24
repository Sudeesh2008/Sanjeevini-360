# Sanjeevini 360 — Vercel full-stack classroom demo

This package includes the website frontend and a serverless backend API. The API stores shared fictional demo requests in a **private Vercel Blob store**, so separate browsers/devices can see the same demo queue.

## Deploy on Vercel

1. Extract this ZIP. The files `index.html`, `app.js`, `styles.css`, `package.json`, and the `api/` folder must be at the repository root.
2. Upload these files to a new GitHub repository (not the ZIP file itself).
3. In Vercel, select **Add New → Project**, import that GitHub repository, and deploy. Vercel detects the static frontend and the `/api/requests` serverless function.
4. Open the Vercel project → **Storage** → **Create Storage** → **Blob**.
5. Choose **Private** access, create the store, and connect it to this project for Production (and Preview if you plan to use preview deployments). Vercel automatically provides the Blob connection credentials to the project.
6. Redeploy the project after connecting the Blob store. Open the deployment URL and test by submitting a fictional request.

No Neon, Supabase, or other external database account is required. Vercel Blob is Vercel's own storage product. See the official Vercel guide: https://vercel.com/docs/vercel-blob

## Demo workflow

1. Driver submits a fictional request.
2. Hospital reviewer selects **Verify at hospital**.
3. Control-centre reviewer selects **Approve demo priority** or **Reject**.
4. Track the request using its generated `SJ-xxxxxx` ID.

The page refreshes the shared request list every 20 seconds while visible. The API supports GET, POST, and PATCH at `/api/requests`.

## Optional GPS classroom demonstration

After submitting a fictional request, the driver can select **Start location sharing** and allow the browser location permission. The latest coordinates are shown on the Track Status map. Select **Stop sharing** to stop browser updates and clear the stored demo coordinates. Location updates are sent about every 20 seconds. The browser may require location permission and a secure HTTPS page.

## Important limitations

- This is an educational simulation only. Use fictional names, vehicle numbers, locations, and reasons. Do not enter real patient or personal information.
- The three role screens are demonstration workflow tabs, **not secure authenticated roles**. Anyone with the demo URL can submit requests and use the review buttons. Do not use this package for real operations or sensitive data.
- Vercel Blob stores the shared demo records. The simple JSON-file approach is suitable only for a small classroom demonstration with low simultaneous activity; it is not a production database or dispatch system.
- GPS is implemented only as an optional, consent-based classroom location-sharing demonstration using the device browser location permission and an OpenStreetMap view. It is not continuous background tracking and is not suitable for real ambulance tracking. No real hospital verification, emergency dispatch, traffic-signal control, or connection to public authorities is implemented.
- In a real emergency in India, call 112 or contact local emergency services.


Project credit: Developed by Sudeesh.
