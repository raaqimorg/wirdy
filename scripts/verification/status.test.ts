import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const STATUS = join(import.meta.dir, 'status.ts');
const ROOT = join(import.meta.dir, '..', '..');

const statusIn = (folder: string) => spawnSync('bun', [STATUS], { cwd: folder, encoding: 'utf8' });

describe('the verification status', () => {
  test('counts every dhikr from the root of the repository', () => {
    const { status, stdout } = statusIn(ROOT);
    expect(status).toBe(0);
    expect(stdout).toMatch(/^[1-9]\d* proven, 0 changed, 0 unproven\n/u);
  });

  test('fails where there is no content, instead of counting none', () => {
    const elsewhere = mkdtempSync(join(tmpdir(), 'verification-status-'));
    try {
      const { status, stdout, stderr } = statusIn(elsewhere);
      expect(status).not.toBe(0);
      expect(`${stdout}${stderr}`).toContain('MissingFolder: no content/adhkar folder here');
    } finally {
      rmSync(elsewhere, { recursive: true, force: true });
    }
  });
});
