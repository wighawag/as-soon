// as-soon loads the watched folder's env files (ldenv) before it runs its
// command, so the command sees them. These run the built CLI (`pnpm build`
// first, as `pnpm test` does) on a throwaway folder, without -w (it watches the
// folder itself), and stop it once the command has printed.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'cli.js');
const PRINT = 'console.log("SEE" + "N=" + JSON.stringify({url: process.env.URL, mode: process.env.MODE, only: process.env.ONLY}))';

function folder(files) {
	const dir = mkdtempSync(join(tmpdir(), 'as-soon-test-'));
	for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
	return dir;
}

/** Runs as-soon in `cwd` with `args` before the command, resolves with what the command saw. */
function seen(cwd, args, env = {}) {
	return new Promise((resolve, reject) => {
		const childEnv = {...process.env, ...env};
		for (const key of ['URL', 'MODE', 'ONLY', 'PORT', 'LDENV_CONTEXT', 'LDENV_EXTRA_FILES', 'LDENV_BASE_FOLDER']) {
			if (!(key in env)) delete childEnv[key];
		}
		const child = spawn(process.execPath, [CLI, ...args, process.execPath, '-e', PRINT], {cwd, env: childEnv});
		let out = '';
		let err = '';
		const timer = setTimeout(() => {
			child.kill();
			reject(new Error(`no output in time\nstdout: ${out}\nstderr: ${err}`));
		}, 15000);
		child.stdout.on('data', (data) => {
			out += data;
			const match = /^SEEN=(.*)\r?\n/m.exec(out);
			if (match) {
				clearTimeout(timer);
				child.kill();
				resolve(JSON.parse(match[1]));
			}
		});
		child.stderr.on('data', (data) => (err += data));
		child.on('exit', (code) => {
			if (!/^SEEN=/m.test(out)) {
				clearTimeout(timer);
				reject(new Error(`exited ${code} before the command printed\nstdout: ${out}\nstderr: ${err}`));
			}
		});
	});
}

test('a reference to a value of LDENV_EXTRA_FILES is expanded', async (t) => {
	const dir = folder({
		'.env': 'LDENV_EXTRA_FILES=./ports.env\nURL="http://127.0.0.1:${PORT}"\n',
		'ports.env': 'PORT=8123\n',
	});
	t.after(() => rmSync(dir, {recursive: true, force: true}));
	assert.equal((await seen(dir, [])).url, 'http://127.0.0.1:8123');
});

test('the environment wins over the files', async (t) => {
	const dir = folder({'.env': 'URL=from-file\n'});
	t.after(() => rmSync(dir, {recursive: true, force: true}));
	assert.equal((await seen(dir, [], {URL: 'from-env'})).url, 'from-env');
});

for (const flag of ['-m', '--mode']) {
	test(`${flag} <mode> loads .env.<mode>`, async (t) => {
		const dir = folder({'.env': 'URL=base\n', '.env.dev': 'ONLY=dev\n'});
		t.after(() => rmSync(dir, {recursive: true, force: true}));
		const result = await seen(dir, [flag, 'dev']);
		assert.equal(result.only, 'dev');
		assert.equal(result.url, 'base');
	});
}
