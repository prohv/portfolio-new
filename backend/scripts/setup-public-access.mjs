import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../.env');

function loadEnv(file) {
  const env = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) {
      env[match[1].trim()] = match[2].trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return env;
}

const env = loadEnv(envPath);
const BASE_URL = env.PUBLIC_URL || 'http://localhost:8055';

async function api(endpoint, options = {}, token = null) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg = data?.errors?.[0]?.message || res.statusText;
    throw new Error(`${options.method || 'GET'} ${endpoint} -> ${res.status}: ${msg}`);
  }
  return data;
}

async function ensurePublicRead(token, policyId, collection) {
  const existing = await api(
    `/permissions?filter[policy][_eq]=${policyId}&filter[collection][_eq]=${collection}&filter[action][_eq]=read`,
    {},
    token
  );
  if (existing?.data?.length > 0) {
    console.log(`Public read on "${collection}" already exists.`);
    return;
  }
  await api(
    '/permissions',
    {
      method: 'POST',
      body: JSON.stringify({
        policy: policyId,
        collection,
        action: 'read',
        fields: ['*']
      })
    },
    token
  );
  console.log(`Granted public read on "${collection}".`);
}

async function main() {
  const login = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })
  });
  const token = login.data.access_token;

  const policies = await api('/policies?limit=-1', {}, token);
  const publicPolicy = policies.data.find(p => p.name === '$t:public_label');
  if (!publicPolicy) {
    throw new Error('Could not find Directus Public policy ($t:public_label).');
  }

  await ensurePublicRead(token, publicPolicy.id, 'profile');
  await ensurePublicRead(token, publicPolicy.id, 'projects');
  await ensurePublicRead(token, publicPolicy.id, 'blogs');
  await ensurePublicRead(token, publicPolicy.id, 'certs');
  await ensurePublicRead(token, publicPolicy.id, 'directus_files');

  // Seed initial profile singleton if no row exists yet (singleton returns id: null when empty)
  const existingProfile = await api('/items/profile', {}, token);
  if (!existingProfile?.data?.id) {
    await api(
      '/items/profile',
      {
        method: 'PATCH',
        body: JSON.stringify({
          handle: 'prohv',
          tagline: 'Full-stack builder crafting clean systems, web experiences, and thoughtful software.',
          email: 'proharshv11@gmail.com',
          github_url: 'https://github.com/prohv',
          twitter_url: 'https://x.com/proharshv'
        })
      },
      token
    );
    console.log('Seeded initial "profile" singleton.');
  } else {
    console.log('"profile" singleton already populated.');
  }

  // Verify unauthenticated public endpoints
  for (const col of ['profile', 'projects', 'blogs', 'certs']) {
    const res = await fetch(`${BASE_URL}/items/${col}`);
    if (!res.ok) {
      throw new Error(`Public check failed for /items/${col}: ${res.status}`);
    }
    console.log(`Verified public GET /items/${col} -> ${res.status}`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
