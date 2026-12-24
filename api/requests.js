import { list, get, put } from '@vercel/blob';

const DATA_PATH = 'sanjeevini-360/demo-requests.json';

async function readRequests() {
  const { blobs } = await list({ prefix: DATA_PATH, limit: 1 });
  if (!blobs.some((b) => b.pathname === DATA_PATH)) return [];
  const result = await get(DATA_PATH, { access: 'private' });
  if (!result) return [];
  const raw = await new Response(result.stream).text();
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeRequests(requests) {
  await put(DATA_PATH, JSON.stringify(requests), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 0
  });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const requests = await readRequests();
      return res.status(200).json({ requests });
    }

    if (req.method === 'POST') {
      const body = req.body || {};
      const required = ['id', 'driver', 'vehicle', 'type', 'hospital', 'location'];
      if (required.some((key) => typeof body[key] !== 'string' || !body[key].trim())) {
        return res.status(400).json({ error: 'Please provide all required demo fields.' });
      }
      const requests = await readRequests();
      if (requests.some((r) => r.id === body.id)) {
        return res.status(409).json({ error: 'Request ID already exists. Please try again.' });
      }
      const record = {
        id: body.id.slice(0, 32),
        driver: body.driver.slice(0, 80),
        vehicle: body.vehicle.slice(0, 32),
        type: body.type.slice(0, 50),
        hospital: body.hospital.slice(0, 100),
        location: body.location.slice(0, 120),
        reason: String(body.reason || 'Demo request').slice(0, 250),
        status: 'pending',
        created: new Date().toISOString(),
        gps: null
      };
      requests.push(record);
      await writeRequests(requests);
      return res.status(201).json({ request: record });
    }

    if (req.method === 'PATCH') {
      const { id, status, action, latitude, longitude } = req.body || {};
      if (typeof id !== 'string') return res.status(400).json({ error: 'Invalid request ID.' });
      const requests = await readRequests();
      const record = requests.find((r) => r.id === id);
      if (!record) return res.status(404).json({ error: 'Demo request not found.' });

      if (action === 'location') {
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
            latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
          return res.status(400).json({ error: 'Invalid GPS coordinates.' });
        }
        record.gps = { latitude, longitude, updated: new Date().toISOString() };
      } else if (action === 'stopLocation') {
        record.gps = null;
      } else {
        const allowed = ['verified', 'approved', 'rejected'];
        if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid demo status update.' });
        const validTransition =
          (status === 'verified' && record.status === 'pending') ||
          (status === 'approved' && record.status === 'verified') ||
          (status === 'rejected' && ['pending', 'verified'].includes(record.status));
        if (!validTransition) return res.status(409).json({ error: 'That status change is not allowed.' });
        record.status = status;
      }
      record.updated = new Date().toISOString();
      await writeRequests(requests);
      return res.status(200).json({ request: record });
    }

    res.setHeader('Allow', 'GET, POST, PATCH, OPTIONS');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (error) {
    console.error('Sanjeevini 360 API error:', error);
    return res.status(500).json({ error: 'The demo service could not complete that action. Check that a Vercel Blob store is connected.' });
  }
}
