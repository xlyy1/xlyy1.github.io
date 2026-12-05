// 生成自托管字体子集：Noto Sans SC（中文，可变字重）+ Inter（拉丁）
// 用法：node scripts/fonts.mjs
// 依赖：Python + fontTools（pip install fonttools brotli）
// 源字体首次运行会自动下载到 .tmp/fonts-src（不入库）

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = path.join(root, '.tmp', 'fonts-src');
const out = path.join(root, 'assets', 'fonts');
const html = path.join(root, 'index.html');
const textFile = path.join(src, 'chars.txt');

const SOURCES = {
  cjk: { file: 'NotoSansSC-VF.ttf', url: 'https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@main/Sans/Variable/TTF/Subset/NotoSansSC-VF.ttf' },
  latin: { file: 'InterVariable.woff2', url: 'https://cdn.jsdelivr.net/gh/rsms/inter@v4.0/docs/font-files/InterVariable.woff2' },
};

// 固定要包含的字符：ASCII、常用中文标点、全角符号
const BASE =
  ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`' +
  'abcdefghijklmnopqrstuvwxyz{|}~' +
  '，。、；：？！“”‘’（）【】《》〈〉「」『』—…·～￥×÷≥≤→←↗↘';

mkdirSync(out, { recursive: true });
mkdirSync(src, { recursive: true });

for (const { file, url } of Object.values(SOURCES)) {
  const dest = path.join(src, file);
  if (!existsSync(dest)) {
    console.log(`下载 ${file} …`);
    execFileSync('curl.exe', ['-L', '-sS', '--max-time', '600', '-o', dest, url], { stdio: 'inherit' });
  }
}

// 站点上出现过的所有字符（含 JS 里写死的中文）
const raw = readFileSync(html, 'utf8');
const pageText = raw
  .replace(/<script[\s\S]*?<\/script>/g, ' ')
  .replace(/<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&[a-z]+;/g, ' ');
const chars = [...new Set([...BASE, ...pageText])]
  .filter((c) => c.codePointAt(0) >= 0x20)
  .join('');
writeFileSync(textFile, chars, 'utf8');
console.log(`字符集：${[...chars].length} 个`);

const py = process.env.PYTHON || 'python';

// 中文：保留可变字重轴，子集化
execFileSync(
  py,
  [
    '-m', 'fontTools.subset',
    path.join(src, SOURCES.cjk.file),
    `--text-file=${textFile}`,
    `--output-file=${path.join(out, 'noto-sans-sc.woff2')}`,
    '--flavor=woff2',
    '--layout-features=kern,liga,vert,vrt2',
    '--no-hinting',
    '--desubroutinize',
  ],
  { stdio: 'inherit' },
);

// 拉丁：只要基本拉丁 + 常用标点
execFileSync(
  py,
  [
    '-m', 'fontTools.subset',
    path.join(src, SOURCES.latin.file),
    '--unicodes=U+0020-007E,U+00A0-00FF,U+2010-2027,U+2030-205E,U+20AC,U+2190-2199',
    `--output-file=${path.join(out, 'inter.woff2')}`,
    '--flavor=woff2',
    '--layout-features=kern,liga,tnum',
    '--no-hinting',
  ],
  { stdio: 'inherit' },
);

for (const f of ['noto-sans-sc.woff2', 'inter.woff2']) {
  const s = statSync(path.join(out, f));
  console.log(`${f}: ${(s.size / 1024).toFixed(0)} KB`);
}
