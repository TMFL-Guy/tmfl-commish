import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { writeFile } from 'node:fs/promises';

const token = process.env.GOATCOUNTER_API_KEY;
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || 'null');
if (!token || !serviceAccount) throw new Error('Missing GOATCOUNTER_API_KEY or FIREBASE_SERVICE_ACCOUNT secret.');

const app = initializeApp({ credential: cert(serviceAccount) });
const auth = getAuth(app);
const api = 'https://tmfl.goatcounter.com/api/v0';
const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
const now = new Date();
const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
const iso = d => d.toISOString().replace(/\.\d{3}Z$/, 'Z');

async function goat(path) {
  const response = await fetch(`${api}${path}`, { headers });
  if (!response.ok) throw new Error(`GoatCounter API ${response.status}: ${await response.text()}`);
  return response.json();
}
async function countFirebaseUsers() {
  let count = 0, pageToken;
  do {
    const page = await auth.listUsers(1000, pageToken);
    count += page.users.length;
    pageToken = page.pageToken;
  } while (pageToken);
  return count;
}

const start = '2000-01-01T00:00:00Z';
const end = iso(now);
const [allTime, todayStats, hits, firebaseAccounts] = await Promise.all([
  goat(`/stats/total?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`),
  goat(`/stats/total?start=${encodeURIComponent(iso(today))}&end=${encodeURIComponent(end)}`),
  goat(`/stats/hits?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}&limit=100`),
  countFirebaseUsers()
]);

const pathRows = Array.isArray(hits.hits) ? hits.hits : [];
const topSections = pathRows
  .filter(row => String(row.path || '').replace(/^\//, '').startsWith('section-'))
  .map(row => ({
    name: String(row.path).replace(/^\//, '').replace(/^section-/, '').replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    visits: Number(row.count || 0)
  }))
  .sort((a, b) => b.visits - a.visits)
  .slice(0, 5);

const payload = {
  updated_at: now.toISOString(),
  total_visits: Math.max(0, Number(allTime.total || 0) - Number(allTime.total_events || 0)),
  today_visits: Math.max(0, Number(todayStats.total || 0) - Number(todayStats.total_events || 0)),
  firebase_accounts: firebaseAccounts,
  top_sections: topSections
};
await writeFile('tmfl-analytics.json', JSON.stringify(payload, null, 2) + '\n');
console.log('Updated analytics snapshot:', payload);
