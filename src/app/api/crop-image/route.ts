import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { constants as fsConstants } from 'fs';

function getContentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'application/octet-stream';
}

async function tryPaths(paths: string[]): Promise<string | null> {
  for (const p of paths) {
    try {
      await fs.access(p, fsConstants.R_OK);
      return p;
    } catch {}
  }
  return null;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');
    const name = (searchParams.get('name') || '').toLowerCase().trim();
    const variant = searchParams.get('variant');

    if (!type || !variant) {
      return NextResponse.json({ error: 'type and variant are required' }, { status: 400 });
    }

    const repoRoot = process.cwd();
    // Try both capitalizations under "data source"
    const dataSourceBases = [
      path.join(repoRoot, 'data source', 'images'),
      path.join(repoRoot, 'data source', 'Images'),
    ];
    const publicBase = path.join(repoRoot, 'public', 'images');

    const candidatePaths: string[] = [];

    const pushCandidates = (base: string) => {
      if (type === 'crop') {
        if (!name) return;
        const cropDir = path.join(base, name);
        candidatePaths.push(
          path.join(cropDir, `${variant}.jpg`),
          path.join(cropDir, `${variant}.jpeg`),
          path.join(cropDir, `${variant}.png`)
        );
      } else if (type === 'soil') {
        const soilDir = path.join(base, 'soil');
        const fileStem = variant === 'night' ? 'soil_night' : variant === 'day' ? 'soil_day' : `soil_${variant}`;
        candidatePaths.push(
          path.join(soilDir, `${fileStem}.jpg`),
          path.join(soilDir, `${fileStem}.jpeg`),
          path.join(soilDir, `${fileStem}.png`),
        );
      }
    };

    // Prefer data source first (both capitalizations), then public
    dataSourceBases.forEach(pushCandidates);
    pushCandidates(publicBase);

    const found = await tryPaths(candidatePaths);
    if (!found) {
      return NextResponse.json({ error: 'image not found for given query' }, { status: 404 });
    }

    const content = await fs.readFile(found);
    const contentType = getContentType(found);
    return new NextResponse(content, {
      status: 200,
      headers: { 'Content-Type': contentType, 'Cache-Control': 'public, max-age=60, s-maxage=60' }
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Unknown error' }, { status: 500 });
  }
}
