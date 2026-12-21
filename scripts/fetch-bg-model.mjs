import fs from 'node:fs/promises';
import path from 'node:path';

const MODEL_VERSION = '1.7.0';
const BASE_CDN = `https://staticimgly.com/@imgly/background-removal-data/${MODEL_VERSION}/dist/`;
const OUT_DIR = path.resolve(process.cwd(), 'public', 'imgly');
const REQUIRED_KEYS = [
  '/models/isnet_quint8',
  '/onnxruntime-web/ort-wasm-simd-threaded.wasm',
  '/onnxruntime-web/ort-wasm-simd-threaded.mjs',
];

async function fileHasExpectedSize(filePath, expectedSize) {
  try {
    const stat = await fs.stat(filePath);
    return stat.size === expectedSize;
  } catch {
    return false;
  }
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const manifestRes = await fetch(`${BASE_CDN}resources.json`);
  if (!manifestRes.ok) {
    throw new Error(`Gagal mengunduh resources.json (${manifestRes.status})`);
  }
  const fullManifest = await manifestRes.json();
  const filteredManifest = {};

  for (const key of REQUIRED_KEYS) {
    const entry = fullManifest[key];
    if (!entry) {
      throw new Error(`Entry ${key} tidak ditemukan di resources.json`);
    }
    filteredManifest[key] = entry;

    for (const chunk of entry.chunks) {
      const expectedBytes = chunk.offsets[1] - chunk.offsets[0];
      const outPath = path.join(OUT_DIR, chunk.name);
      if (await fileHasExpectedSize(outPath, expectedBytes)) {
        continue;
      }

      const chunkRes = await fetch(`${BASE_CDN}${chunk.name}`);
      if (!chunkRes.ok) {
        throw new Error(`Gagal mengunduh chunk ${chunk.name} (${chunkRes.status})`);
      }
      const buf = Buffer.from(await chunkRes.arrayBuffer());
      if (buf.byteLength !== expectedBytes) {
        throw new Error(
          `Ukuran chunk ${chunk.name} tidak cocok: expected ${expectedBytes}, got ${buf.byteLength}`
        );
      }
      await fs.writeFile(outPath, buf);
      process.stdout.write(`Fetched ${chunk.name} (${(buf.byteLength / 1024).toFixed(0)} KB)\n`);
    }
  }

  await fs.writeFile(
    path.join(OUT_DIR, 'resources.json'),
    JSON.stringify(filteredManifest, null, 2),
    'utf8'
  );
  process.stdout.write(`Offline AI background removal assets ready at ${OUT_DIR}\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
