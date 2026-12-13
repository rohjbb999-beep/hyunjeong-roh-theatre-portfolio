import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({mode}) => {
  const isPages = mode === 'pages';
  return {
    base: isPages ? './' : '/',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const unusedChatAssets = path.resolve(distDir, 'assets/aistudio');
          if (fs.existsSync(unusedChatAssets)) {
            fs.rmSync(unusedChatAssets, {recursive: true, force: true});
          }

          const liveSnapshotPath = path.resolve(__dirname, 'public/portfolio-assets/.live-snapshot.json');
          const distSnapshotPath = path.resolve(distDir, 'portfolio-snapshot.json');
          if (fs.existsSync(liveSnapshotPath)) {
            try {
              const liveRaw = fs.readFileSync(liveSnapshotPath, 'utf8');
              const liveJson = JSON.parse(liveRaw) as {snapshotVersion?: number} | null;
              let distVersion = 0;
              if (fs.existsSync(distSnapshotPath)) {
                const distJson = JSON.parse(fs.readFileSync(distSnapshotPath, 'utf8')) as {
                  snapshotVersion?: number;
                } | null;
                if (typeof distJson?.snapshotVersion === 'number') {
                  distVersion = distJson.snapshotVersion;
                }
              }
              const liveVersion =
                typeof liveJson?.snapshotVersion === 'number' ? liveJson.snapshotVersion : 0;
              if (liveJson && (liveVersion >= distVersion || !fs.existsSync(distSnapshotPath))) {
                fs.writeFileSync(distSnapshotPath, liveRaw, 'utf8');
              }
            } catch {
              // ignore malformed live snapshot
            }
          }

          for (const dotFile of ['.hash-index.json', '.live-snapshot.json']) {
            const distDot = path.resolve(distDir, 'portfolio-assets', dotFile);
            if (fs.existsSync(distDot)) {
              fs.rmSync(distDot, {force: true});
            }
          }

          if (isPages && fs.existsSync(distSnapshotPath)) {
            const snapshot = JSON.parse(fs.readFileSync(distSnapshotPath, 'utf8'), (_key, value) =>
              typeof value === 'string' && value.startsWith('/portfolio-assets/') ? `.${value}` : value
            );
            if (!snapshot.showPublicContactInfo) {
              delete snapshot.contactPhone;
            }
            fs.writeFileSync(distSnapshotPath, JSON.stringify(snapshot, null, 2));
            fs.closeSync(fs.openSync(path.join(distDir, '.nojekyll'), 'w'));
          }

          if (isPages) {
            const indexPath = path.join(distDir, 'index.html');
            const html = fs.readFileSync(indexPath, 'utf8');
            fs.writeFileSync(indexPath, html.replace('<head>', '<head>\n    <base href="./" />'));
            for (const route of ['bio', 'works', 'resume', 'contact']) {
              const routeDir = path.join(distDir, route);
              fs.mkdirSync(routeDir, {recursive: true});
              fs.writeFileSync(
                path.join(routeDir, 'index.html'),
                html.replace('<head>', '<head>\n    <base href="../" />')
              );
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
