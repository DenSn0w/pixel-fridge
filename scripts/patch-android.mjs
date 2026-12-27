import fs from 'node:fs';
import path from 'node:path';

const resDir = path.resolve('android/app/src/main/res');
const icon512 = path.resolve('public/icon-512.png');
const icon192 = path.resolve('public/icon-192.png');

if (!fs.existsSync(resDir)) {
  console.error('Android res directory not found:', resDir);
  process.exit(1);
}

// Replace mipmap launcher icons with crisp pixel-art fridge PNGs
for (const entry of fs.readdirSync(resDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const fullDir = path.join(resDir, entry.name);

  if (entry.name.startsWith('mipmap-anydpi')) {
    fs.rmSync(fullDir, { recursive: true, force: true });
    console.log('Removed adaptive icon override dir:', entry.name);
    continue;
  }

  if (entry.name.startsWith('mipmap-')) {
    const src = entry.name.includes('xxxhdpi') || entry.name.includes('xxhdpi') ? icon512 : icon192;
    for (const file of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
      const target = path.join(fullDir, file);
      if (fs.existsSync(target)) {
        fs.copyFileSync(src, target);
      }
    }
    console.log('Patched icons in:', entry.name);
  }
}

// Verify INTERNET permission in AndroidManifest.xml
const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');
if (!manifest.includes('android.permission.INTERNET')) {
  manifest = manifest.replace(
    '<application',
    '    <uses-permission android:name="android.permission.INTERNET" />\n\n    <application'
  );
  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Added INTERNET permission to AndroidManifest.xml');
} else {
  console.log('AndroidManifest.xml already has INTERNET permission');
}
