import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, posix } from 'node:path';

const OWNER = 'dandudakshithasree-sudo';
const REPO = 'Vendor-Pulse-Lite';
const TOKEN = process.env.GH_TOKEN;
const BASE = 'https://api.github.com';
const PROJECT_ROOT = process.argv[2] || '.';
const BRANCH = 'main';

const IGNORE = new Set([
  'node_modules', '.mongodb-binaries', 'dist', 'build', '.env',
  '.git', '.DS_Store', 'Thumbs.db', 'package-lock.json',
]);

function shouldIgnore(name) {
  return IGNORE.has(name) || name.startsWith('.');
}

function collectFiles(dir, base) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    if (shouldIgnore(entry)) continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      results.push(...collectFiles(full, base));
    } else if (st.isFile() && st.size < 50_000_000) {
      const rel = posix.normalize(relative(base, full).replace(/\\/g, '/'));
      results.push({ path: rel, fullPath: full });
    }
  }
  return results;
}

async function api(method, path, body) {
  const url = `${BASE}${path}`;
  const opts = {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  };
  if (body) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(url, opts);
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`GitHub API ${method} ${path} → ${res.status}: ${text}`);
  }
  return text ? JSON.parse(text) : null;
}

async function createBlob(content, encoding = 'base64') {
  const { sha } = await api('POST', `/repos/${OWNER}/${REPO}/git/blobs`, { content, encoding });
  return sha;
}

async function run() {
  console.log('Collecting project files...');
  const files = collectFiles(PROJECT_ROOT, PROJECT_ROOT);
  console.log(`Found ${files.length} files to upload.`);

  // Check if repo has any commits
  let parentSha = null;
  let baseTreeSha = null;
  try {
    const ref = await api('GET', `/repos/${OWNER}/${REPO}/git/ref/heads/${BRANCH}`);
    parentSha = ref.object.sha;
    const commit = await api('GET', `/repos/${OWNER}/${REPO}/git/commits/${parentSha}`);
    baseTreeSha = commit.tree.sha;
    console.log(`Existing branch "${BRANCH}" found (commit ${parentSha.slice(0, 7)}).`);
  } catch {
    console.log(`Branch "${BRANCH}" not found — will create initial commit.`);
  }

  // Create blobs in batches of 5
  console.log('Creating blobs...');
  const treeEntries = [];
  for (let i = 0; i < files.length; i += 5) {
    const batch = files.slice(i, i + 5);
    const results = await Promise.all(
      batch.map(async (f) => {
        const content = readFileSync(f.fullPath);
        const b64 = content.toString('base64');
        const sha = await createBlob(b64, 'base64');
        return { path: f.path, mode: '100644', type: 'blob', sha };
      })
    );
    treeEntries.push(...results);
    process.stdout.write(`  ${Math.min(i + 5, files.length)}/${files.length} blobs created\r`);
  }
  console.log();

  // Create tree
  console.log('Creating tree...');
  const treePayload = { tree: treeEntries };
  if (baseTreeSha) treePayload.base_tree = baseTreeSha;
  const tree = await api('POST', `/repos/${OWNER}/${REPO}/git/trees`, treePayload);

  // Create commit
  console.log('Creating commit...');
  const commitPayload = {
    message: 'feat: VendorPulse Lite — full-stack PO tracker & supplier OTD analytics\n\nBackend: Express + Mongoose + Zod + MongoDB aggregation pipeline\nFrontend: React (Vite) + Tailwind CSS + Lucide-React\nIncludes seed data (22 Indian B2B POs across 5 suppliers)',
    tree: tree.sha,
    ...(parentSha ? { parents: [parentSha] } : { parents: [] }),
  };
  const commit = await api('POST', `/repos/${OWNER}/${REPO}/git/commits`, commitPayload);

  // Update or create ref
  console.log('Updating branch ref...');
  if (parentSha) {
    await api('PATCH', `/repos/${OWNER}/${REPO}/git/refs/heads/${BRANCH}`, {
      sha: commit.sha,
      force: true,
    });
  } else {
    await api('POST', `/repos/${OWNER}/${REPO}/git/refs`, {
      ref: `refs/heads/${BRANCH}`,
      sha: commit.sha,
    });
  }

  console.log(`\n✅ All ${files.length} files pushed to https://github.com/${OWNER}/${REPO}`);
  console.log(`   Commit: ${commit.sha.slice(0, 7)} on branch "${BRANCH}"`);
}

run().catch((err) => {
  console.error('FATAL:', err.message);
  process.exit(1);
});
