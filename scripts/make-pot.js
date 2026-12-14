// Builds languages/<name>.pot with EVERY translatable string, then points the JS string
// references at the build/ files that really contain them.
//
// Why: the built JS is minified, wp-cli cannot read strings out of it. The src/ files
// are readable, but WordPress never loads a src/ file. So we read src/ (and PHP) with
// wp-cli, then look inside the built files to see which of them uses each string, and
// write those "build/..." references. `wp i18n make-json` (or translate.wordpress.org)
// then produces the JSON for the right script, view scripts included.
//
// Usage: node scripts/make-pot.js <pot-name>      (run by npm run i18n-pot)
// The pot name is also the text domain.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const name = process.argv[2];
if (!name) {
	console.error('Usage: node scripts/make-pot.js <pot-name>');
	process.exit(1);
}

const root = path.resolve(__dirname, '..');
const pot = path.join(root, 'languages', name + '.pot');

// 1. Extract from source and PHP. build/ is skipped on purpose (minified).
const wp = process.platform === 'win32' ? 'wp.bat' : 'wp';
const res = spawnSync(
	wp,
	['i18n', 'make-pot', '.', pot, '--slug=' + name, '--exclude=build,node_modules,vendor,tests,languages,bin,scripts'],
	{ cwd: root, stdio: 'inherit', shell: true }
);
if (res.status !== 0) {
	process.exit(res.status || 1);
}

// 2. The JS files that ship in build/ (skip icon libraries and licence files).
const built = [];
const walk = (dir) => {
	for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
		const p = path.join(dir, e.name);
		if (e.isDirectory()) {
			walk(p);
		} else if (e.name.endsWith('.js') && !/^bpl-icon|\.min\.js$/.test(e.name)) {
			built.push(path.relative(root, p).split(path.sep).join('/'));
		}
	}
};
if (fs.existsSync(path.join(root, 'build'))) {
	walk(path.join(root, 'build'));
}

// 3. Strings each built file uses with this text domain: a literal right before ,"domain".
const BS = String.fromCharCode(92);
const unescapeJs = (s) => {
	let out = '';
	for (let i = 0; i < s.length; i++) {
		const c = s[i];
		if (c !== BS) {
			out += c;
			continue;
		}
		const n = s[++i];
		if (n === 'n') out += '\n';
		else if (n === 't') out += '\t';
		else if (n === 'u') {
			out += String.fromCharCode(parseInt(s.slice(i + 1, i + 5), 16));
			i += 4;
		} else out += n;
	}
	return out;
};
const needles = [',"' + name + '"', ",'" + name + "'", ', "' + name + '"', ", '" + name + "'"];
const usedBy = new Map(); // string -> Set(build file)
for (const f of built) {
	const s = fs.readFileSync(path.join(root, f), 'utf8');
	for (const needle of needles) {
		let i = -1;
		while ((i = s.indexOf(needle, i + 1)) !== -1) {
			const end = i - 1;
			const q = s[end];
			if (q !== '"' && q !== "'" && q !== '`') continue;
			let start = end - 1;
			while (start >= 0) {
				if (s[start] === q) {
					let bs = 0;
					for (let k = start - 1; s[k] === BS; k--) bs++;
					if (bs % 2 === 0) break;
				}
				start--;
			}
			if (start < 0 || end - start > 1500) continue;
			const text = unescapeJs(s.slice(start + 1, end));
			if (!usedBy.has(text)) usedBy.set(text, new Set());
			usedBy.get(text).add(f);
		}
	}
	// _n( single, plural, count, domain ): the count sits before the domain, so the
	// search above misses these. Keyed by the single form, like the msgid.
	const str = '("(?:[^"\\\\]|\\\\.)*"|\'(?:[^\'\\\\]|\\\\.)*\')';
	const plural = new RegExp(str + '\\s*,\\s*' + str + '\\s*,\\s*[^,()"\';{}]{1,60}?\\s*,\\s*["\']' + name + '["\']', 'g');
	let m;
	while ((m = plural.exec(s))) {
		const text = unescapeJs(m[1].slice(1, -1));
		if (!usedBy.has(text)) usedBy.set(text, new Set());
		usedBy.get(text).add(f);
	}
}

const unescapePo = (lines) => {
	const joined = lines.map((l) => l.replace(/^"/, '').replace(/"$/, '')).join('');
	return unescapeJs(joined);
};
const msgidOf = (entry) => {
	const lines = entry.split(/\r?\n/);
	const at = lines.findIndex((l) => l.startsWith('msgid '));
	if (at < 0) return null;
	const idLines = [lines[at].replace(/^msgid /, '')];
	for (let j = at + 1; j < lines.length && lines[j].startsWith('"'); j++) idLines.push(lines[j]);
	const ctx = lines.find((l) => l.startsWith('msgctxt ')) || '';
	return { text: unescapePo(idLines), key: ctx + '\u0004' + unescapePo(idLines) };
};
const entries = fs.readFileSync(pot, 'utf8').split(/\r?\n\r?\n/);

// 4. bpl-tools strings. Its __() calls have no domain in the source; babel gives them
// this one at build time, so wp-cli skips them above. Read ../bpl-tools (read only) with
// any domain and keep the strings the build really uses with this domain.
const bpl = path.resolve(root, '..', 'bpl-tools');
if (fs.existsSync(bpl)) {
	const tmp = path.join(root, 'languages', name + '-bpl.tmp.pot');
	const r = spawnSync(
		wp,
		['i18n', 'make-pot', JSON.stringify(bpl), JSON.stringify(tmp), '--ignore-domain', '--skip-php', '--skip-block-json', '--skip-theme-json', '--exclude=node_modules,vendor,bin,dist,build'],
		{ cwd: root, stdio: 'inherit', shell: true }
	);
	if (r.status === 0 && fs.existsSync(tmp)) {
		const have = new Set(entries.map(msgidOf).filter(Boolean).map((m) => m.key));
		// The build swaps some bpl-tools upsell text (wording-loader.js); the .pot follows it.
		const swap = new Map(
			Object.values(require('./wording-loader').WORDING).flat().map(([from, to]) => [from.slice(1, -1), to.slice(1, -1)])
		);
		let added = 0;
		fs.readFileSync(tmp, 'utf8').split(/\r?\n\r?\n/).forEach((original) => {
			let entry = original;
			let m = msgidOf(entry);
			if (m && swap.has(m.text)) {
				entry = entry.replace(/^msgid .*(\r?\n".*)*/m, 'msgid ' + JSON.stringify(swap.get(m.text)));
				m = msgidOf(entry);
			}
			if (!m || !m.text || have.has(m.key) || !usedBy.has(m.text)) return;
			have.add(m.key);
			entries.push(entry);
			added++;
		});
		console.log('make-pot.js: ' + added + ' bpl-tools strings added');
	}
	fs.rmSync(tmp, { force: true });
}

// 5. Rewrite each entry's "#: src/..." references.
let matched = 0;
let fallback = 0;
const out = entries.map((entry) => {
	const id = msgidOf(entry);
	if (!id) return entry;
	const { text } = id;
	const lines = entry.split(/\r?\n/);
	// A JS/TS source reference: anything that is not under build/ (src/, dashboard/, ...).
	const isJsSrc = (r) => /\.(jsx?|tsx?)(:\d+)?$/.test(r) && !/^build\//.test(r);
	const isSrcRef = (l) => l.startsWith('#: ') && l.slice(3).split(' ').some(isJsSrc);
	if (!lines.some(isSrcRef)) return entry;

	const files = usedBy.get(text);
	const kept = [];
	for (const l of lines) {
		if (!l.startsWith('#: ')) {
			kept.push(l);
			continue;
		}
		// keep PHP and other references, drop src ones
		const refs = l.slice(3).split(' ').filter((r) => !isJsSrc(r));
		if (refs.length) kept.push('#: ' + refs.join(' '));
	}
	if (files && files.size) {
		matched++;
		const at = kept.findIndex((l) => !l.startsWith('#'));
		kept.splice(at < 0 ? kept.length : at, 0, '#: ' + [...files].join(' '));
	} else {
		fallback++;
	}
	return kept.join('\n');
});
fs.writeFileSync(pot, out.join('\n\n'));
console.log('make-pot.js: ' + matched + ' strings tied to build files, ' + fallback + ' without a build reference');
