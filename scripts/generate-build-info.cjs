const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const crypto = require('crypto');

function getGitCommit() {
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
  } catch (e) {
    return 'local-dev';
  }
}

function computeDirectoryHash(dirPath) {
  if (!fs.existsSync(dirPath)) return 'unbuilt';
  const hash = crypto.createHash('sha256');
  const files = [];

  function scan(dir) {
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) {
        scan(full);
      } else if (item.isFile() && !item.name.endsWith('.map') && !item.name.endsWith('build-info.json')) {
        files.push(full);
      }
    }
  }

  scan(dirPath);
  files.sort();

  for (const f of files) {
    hash.update(path.relative(dirPath, f));
    hash.update(fs.readFileSync(f));
  }

  return hash.digest('hex').substring(0, 16);
}

const root = path.resolve(__dirname, '..');
const commit = getGitCommit();
const timestamp = new Date().toISOString();
const version = '1.0.3';
const versionCode = 4;

// Compute dist hashes if built
const customerDist = path.join(root, 'frontend', 'customer', 'dist');
const adminDist = path.join(root, 'frontend', 'admin', 'dist');

const customerBundleHash = computeDirectoryHash(customerDist);
const adminBundleHash = computeDirectoryHash(adminDist);

const customerBuildInfo = {
  version,
  versionCode,
  commitHash: commit,
  buildTime: timestamp,
  bundleHash: customerBundleHash,
  environment: process.env.NODE_ENV || 'production'
};

const adminBuildInfo = {
  version,
  versionCode,
  commitHash: commit,
  buildTime: timestamp,
  bundleHash: adminBundleHash,
  environment: process.env.NODE_ENV || 'production'
};

// Write to customer src and public (build-info.json and version.json)
const custSrc = path.join(root, 'frontend', 'customer', 'src', 'build-info.json');
const custPub = path.join(root, 'frontend', 'customer', 'public', 'build-info.json');
const custVerPub = path.join(root, 'frontend', 'customer', 'public', 'version.json');
const custVerSrc = path.join(root, 'frontend', 'customer', 'src', 'version.json');
fs.writeFileSync(custSrc, JSON.stringify(customerBuildInfo, null, 2));
fs.writeFileSync(custPub, JSON.stringify(customerBuildInfo, null, 2));
fs.writeFileSync(custVerPub, JSON.stringify(customerBuildInfo, null, 2));
fs.writeFileSync(custVerSrc, JSON.stringify(customerBuildInfo, null, 2));

// Write to admin src and public (build-info.json and version.json)
const adminSrc = path.join(root, 'frontend', 'admin', 'src', 'build-info.json');
const adminPub = path.join(root, 'frontend', 'admin', 'public', 'build-info.json');
const adminVerPub = path.join(root, 'frontend', 'admin', 'public', 'version.json');
const adminVerSrc = path.join(root, 'frontend', 'admin', 'src', 'version.json');
fs.writeFileSync(adminSrc, JSON.stringify(adminBuildInfo, null, 2));
fs.writeFileSync(adminPub, JSON.stringify(adminBuildInfo, null, 2));
fs.writeFileSync(adminVerPub, JSON.stringify(adminBuildInfo, null, 2));
fs.writeFileSync(adminVerSrc, JSON.stringify(adminBuildInfo, null, 2));

console.log('[BuildInfo] Generated build and version metadata (v1.0.3, code 4):');
console.log('Customer:', customerBuildInfo);
console.log('Admin:', adminBuildInfo);
