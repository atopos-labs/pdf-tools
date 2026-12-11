import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export async function withTemporaryFiles<T>(work: (directory: string) => Promise<T>): Promise<T> {
    const directory = await mkdtemp(join(tmpdir(), 'pdf-tools-'));
    try {
        return await work(directory);
    } finally {
        await rm(directory, { recursive: true, force: true, maxRetries: 3 });
    }
}

export async function runNative(executable: string, args: string[], timeout: number) {
    await execFileAsync(executable, args, { timeout, maxBuffer: 1024 * 1024, windowsHide: true });
}
