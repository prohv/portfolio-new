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

async function waitForServer(retries = 20) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(`${BASE_URL}/server/ping`);
      if (res.ok) return;
    } catch {
      // server still booting
    }
    await new Promise(r => setTimeout(r, 1500));
  }
  throw new Error(`Directus did not respond at ${BASE_URL}/server/ping`);
}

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

async function ensureCollection(token, collectionDef) {
  try {
    await api(`/collections/${collectionDef.collection}`, {}, token);
    console.log(`Collection "${collectionDef.collection}" already exists.`);
  } catch {
    await api('/collections', { method: 'POST', body: JSON.stringify(collectionDef) }, token);
    console.log(`Created collection "${collectionDef.collection}".`);
  }
}

async function ensureField(token, collection, fieldDef) {
  try {
    await api(`/fields/${collection}/${fieldDef.field}`, {}, token);
  } catch {
    await api(`/fields/${collection}`, { method: 'POST', body: JSON.stringify(fieldDef) }, token);
    console.log(`  Added field "${collection}.${fieldDef.field}".`);
  }
}

async function ensureFileRelation(token, collection, field) {
  const existing = await api(`/relations/${collection}`, {}, token);
  const hasRelation = existing?.data?.some(r => r.field === field);
  if (!hasRelation) {
    await api(
      '/relations',
      {
        method: 'POST',
        body: JSON.stringify({
          collection,
          field,
          related_collection: 'directus_files',
          schema: { on_delete: 'SET NULL' }
        })
      },
      token
    );
    console.log(`  Linked file relation "${collection}.${field}" -> directus_files.`);
  }
}

const statusField = {
  field: 'status',
  type: 'string',
  schema: { default_value: 'published', is_nullable: false },
  meta: {
    interface: 'select-dropdown',
    width: 'half',
    options: {
      choices: [
        { text: 'Published', value: 'published' },
        { text: 'Draft', value: 'draft' }
      ]
    }
  }
};

const sortField = {
  field: 'sort',
  type: 'integer',
  schema: { is_nullable: true },
  meta: { interface: 'input', hidden: false, width: 'half', note: 'Lower numbers appear first' }
};

async function main() {
  await waitForServer();
  const login = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })
  });
  const token = login.data.access_token;

  // 1. profile (Singleton)
  await ensureCollection(token, {
    collection: 'profile',
    meta: { singleton: true, icon: 'person', note: 'Landing hero and Connect page details' },
    schema: {}
  });
  for (const f of [
    { field: 'handle', type: 'string', schema: { default_value: 'prohv' }, meta: { interface: 'input', width: 'half', required: true } },
    { field: 'tagline', type: 'text', meta: { interface: 'input-multiline', width: 'full', required: true } },
    { field: 'email', type: 'string', meta: { interface: 'input', width: 'half', required: true } },
    { field: 'github_url', type: 'string', meta: { interface: 'input', width: 'half' } },
    { field: 'twitter_url', type: 'string', meta: { interface: 'input', width: 'half' } },
    { field: 'resume', type: 'uuid', meta: { interface: 'file', width: 'half', note: 'PDF resume' } }
  ]) {
    await ensureField(token, 'profile', f);
  }
  await ensureFileRelation(token, 'profile', 'resume');

  // 2. projects
  await ensureCollection(token, {
    collection: 'projects',
    meta: { icon: 'code', sort_field: 'sort', note: 'Portfolio projects' },
    schema: {}
  });
  for (const f of [
    statusField,
    sortField,
    { field: 'title', type: 'string', meta: { interface: 'input', width: 'half', required: true } },
    { field: 'description', type: 'text', meta: { interface: 'input-multiline', width: 'full', required: true } },
    { field: 'image', type: 'uuid', meta: { interface: 'file-image', width: 'full' } },
    { field: 'github_url', type: 'string', meta: { interface: 'input', width: 'half' } },
    { field: 'live_url', type: 'string', meta: { interface: 'input', width: 'half' } }
  ]) {
    await ensureField(token, 'projects', f);
  }
  await ensureFileRelation(token, 'projects', 'image');

  // 3. blogs
  await ensureCollection(token, {
    collection: 'blogs',
    meta: { icon: 'article', sort_field: 'sort', note: 'Medium blog posts' },
    schema: {}
  });
  for (const f of [
    statusField,
    sortField,
    { field: 'title', type: 'string', meta: { interface: 'input', width: 'half', required: true } },
    { field: 'description', type: 'text', meta: { interface: 'input-multiline', width: 'full', required: true } },
    { field: 'cover_image', type: 'uuid', meta: { interface: 'file-image', width: 'full', required: true } },
    { field: 'medium_url', type: 'string', meta: { interface: 'input', width: 'full', required: true } }
  ]) {
    await ensureField(token, 'blogs', f);
  }
  await ensureFileRelation(token, 'blogs', 'cover_image');

  // 4. certs
  await ensureCollection(token, {
    collection: 'certs',
    meta: { icon: 'verified', sort_field: 'sort', note: 'Certifications' },
    schema: {}
  });
  for (const f of [
    statusField,
    sortField,
    { field: 'title', type: 'string', meta: { interface: 'input', width: 'half', required: true } },
    { field: 'credential_url', type: 'string', meta: { interface: 'input', width: 'half', required: true } }
  ]) {
    await ensureField(token, 'certs', f);
  }

  console.log('Directus schema setup complete.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
