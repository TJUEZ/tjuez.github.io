/**
 * 把博客文章导出为 CSDN / 知乎可用的 Markdown，并通过 Wechatsync 同步为草稿。
 *
 *   pnpm sync:status                     列出未同步或同步后又修改过的文章
 *   pnpm sync:export <slug...|--all>     导出到 syndicate/<slug>.md（不上传）
 *   pnpm sync:publish <slug...> [-p zhihu,csdn] [--dry-run]
 *                                        导出后调用 Wechatsync CLI 存为草稿，成功后记录到 syndicate.json
 *
 * Wechatsync 通过本机 Chrome 扩展使用你的登录态，只在本机运行，不要放进 CI。
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const POSTS_DIR = path.join(ROOT, "src/content/posts");
const OUT_DIR = path.join(ROOT, "syndicate");
const STATE_FILE = path.join(ROOT, "syndicate.json");
const SITE = "https://tjuez.github.io";
const WECHATSYNC = "@wechatsync/cli@1.2.1";
const DEFAULT_PLATFORMS = ["zhihu", "csdn"];

type Post = { file: string; slug: string; title: string; data: Record<string, string>; body: string; hash: string };
type State = Record<string, { hash: string; platforms: Record<string, string> }>;

function listPostFiles(dir: string): string[] {
	return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		const p = path.join(dir, e.name);
		if (e.isDirectory()) return listPostFiles(p);
		return /\.mdx?$/.test(e.name) ? [p] : [];
	});
}

function unquote(v: string): string {
	const t = v.trim();
	if (/^".*"$/.test(t)) return t.slice(1, -1).replace(/\\"/g, '"');
	return t.replace(/^'(.*)'$/, "$1");
}

function readPost(file: string): Post | null {
	const raw = fs.readFileSync(file, "utf-8");
	const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
	if (!m) return null;
	const data: Record<string, string> = {};
	for (const line of m[1].split(/\r?\n/)) {
		const kv = line.match(/^(\w+):\s*(.*)$/);
		if (kv) data[kv[1]] = unquote(kv[2]);
	}
	const rel = path.relative(POSTS_DIR, file).replace(/\\/g, "/");
	const slug = data.slug || rel.replace(/\.mdx?$/, "").replace(/\/index$/, "");
	const hash = createHash("sha256").update(raw).digest("hex").slice(0, 16);
	return { file, slug, title: data.title || slug, data, body: m[2], hash };
}

function loadPosts(): Post[] {
	return listPostFiles(POSTS_DIR)
		.map(readPost)
		.filter((p): p is Post => p !== null)
		.filter((p) => p.data.draft !== "true" && !p.data.password);
}

function loadState(): State {
	return fs.existsSync(STATE_FILE) ? JSON.parse(fs.readFileSync(STATE_FILE, "utf-8")) : {};
}

function absUrl(url: string, post: Post): string {
	if (/^([a-z]+:|#|\/\/)/i.test(url)) return url;
	if (url.startsWith("/")) return SITE + url;
	// 相对路径：改成相对导出目录的路径，Wechatsync 会把本地图片上传到目标平台
	const abs = path.resolve(path.dirname(post.file), decodeURI(url));
	return encodeURI(path.relative(OUT_DIR, abs).replace(/\\/g, "/"));
}

/** 只改写围栏代码块之外的内容 */
function mapOutsideFences(md: string, fn: (text: string) => string): string {
	const parts = md.split(/(^(?:```|~~~)[^\n]*\n[\s\S]*?^(?:```|~~~)[ \t]*$)/m);
	return parts.map((part, i) => (i % 2 === 1 ? part : fn(part))).join("");
}

const CALLOUT_LABELS: Record<string, string> = {
	note: "注意",
	tip: "提示",
	important: "重要",
	warning: "警告",
	caution: "小心",
};

function convert(post: Post): string {
	let md = post.body.replace(/^<!--\s*more\s*-->[ \t]*\n?/gm, "");

	// 代码块：去掉 Expressive Code 的 meta（title=、{1-3}、ins=、wrap 等），只保留语言
	md = md.replace(/^(```|~~~)[ \t]*([\w+#.-]*)[^\n]*$/gm, (_m, fence: string, lang: string) => {
		const diffLang = _m.match(/lang="([\w+#.-]+)"/);
		return fence + (lang === "diff" && diffLang ? "diff" : lang);
	});

	md = mapOutsideFences(md, (text) => {
		let t = text;
		// ::github{repo="owner/name"} → 链接
		t = t.replace(/^::github\{repo="([^"]+)"\}[ \t]*$/gm, "[$1](https://github.com/$1)");
		// 代码组容器直接拆开
		t = t.replace(/^:::\s*code-group[^\n]*\n/gm, "");
		// :::note[标题] … ::: → 引用块
		t = t.replace(
			/^:::(\w+)(?:\[([^\]]*)\])?[^\n]*\n([\s\S]*?)^:::[ \t]*$/gm,
			(_m, kind: string, title: string | undefined, inner: string) => {
				const head = `**${title || CALLOUT_LABELS[kind.toLowerCase()] || kind}**`;
				const lines = [head, "", ...inner.trimEnd().split("\n")];
				return lines.map((l) => (l ? `> ${l}` : ">")).join("\n");
			},
		);
		t = t.replace(/^:::[ \t]*$/gm, "");
		// > [!NOTE] 自定义标题 → > **自定义标题**
		t = t.replace(
			/^>\s*\[!(\w+)\][ \t]*(.*)$/gm,
			(_m, kind: string, title: string) => `> **${title.trim() || CALLOUT_LABELS[kind.toLowerCase()] || kind}**`,
		);
		// 图片与链接改为绝对地址
		t = t.replace(/(!?\[[^\]]*\]\()(<[^>]+>|[^)\s]+)([^)]*\))/g, (_m, pre: string, url: string, post_: string) => {
			const bare = url.replace(/^<|>$/g, "");
			return pre + absUrl(bare, post) + post_;
		});
		return t;
	});

	const link = `${SITE}/posts/${post.slug}/`;
	const footer = `\n\n---\n\n> 原文链接：[${link}](${link})，最新版本以博客为准。\n`;
	// Wechatsync 只去掉标题两侧的引号、不做转义，所以这里不加引号
	return `---\ntitle: ${post.title}\n---\n\n${md.trim()}${footer}`;
}

function exportPost(post: Post): string {
	fs.mkdirSync(OUT_DIR, { recursive: true });
	const out = path.join(OUT_DIR, `${post.slug.replace(/\//g, "__")}.md`);
	fs.writeFileSync(out, convert(post));
	return out;
}

function pick(posts: Post[], args: string[]): Post[] {
	if (args.includes("--all")) return posts;
	const slugs = args.filter((a) => !a.startsWith("-"));
	if (slugs.length === 0) {
		console.error("请指定文章 slug，或使用 --all。可用 slug：\n  " + posts.map((p) => p.slug).join("\n  "));
		process.exit(1);
	}
	return slugs.map((s) => {
		const p = posts.find((x) => x.slug === s || path.basename(x.file).replace(/\.mdx?$/, "") === s);
		if (!p) {
			console.error(`找不到文章：${s}`);
			process.exit(1);
		}
		return p;
	});
}

function optionValue(args: string[], ...names: string[]): string | undefined {
	for (const n of names) {
		const i = args.indexOf(n);
		if (i >= 0) return args[i + 1];
		const eq = args.find((a) => a.startsWith(`${n}=`));
		if (eq) return eq.slice(n.length + 1);
	}
	return undefined;
}

function status(posts: Post[]): void {
	const state = loadState();
	const rows = posts
		.map((p) => {
			const s = state[p.slug];
			const label = !s ? "未同步" : s.hash !== p.hash ? "已修改" : "已同步";
			return { p, s, label };
		})
		.sort((a, b) => (a.p.data.published < b.p.data.published ? 1 : -1));
	for (const { p, s, label } of rows) {
		const where = s ? Object.entries(s.platforms).map(([k, v]) => `${k}@${v}`).join(" ") : "";
		console.log(`${label.padEnd(4, "　")}  ${p.slug.padEnd(28)} ${p.title}  ${where}`);
	}
	const todo = rows.filter((r) => r.label !== "已同步").map((r) => r.p.slug);
	if (todo.length) console.log(`\n同步命令：pnpm sync:publish ${todo.join(" ")}`);
}

function publish(posts: Post[], args: string[]): void {
	const platforms = (optionValue(args, "-p", "--platforms") || DEFAULT_PLATFORMS.join(",")).split(",");
	const dryRun = args.includes("--dry-run");
	const rest = args.filter((a, i) => !["-p", "--platforms"].includes(args[i - 1] ?? "") && !a.startsWith("-p=") && !a.startsWith("--platforms="));
	const state = loadState();
	const today = new Date().toISOString().slice(0, 10);
	for (const post of pick(posts, rest)) {
		const file = exportPost(post);
		console.log(`\n▶ ${post.title} → ${platforms.join(", ")}${dryRun ? "（dry-run）" : ""}`);
		const cmd = ["-y", WECHATSYNC, "sync", file, "-p", platforms.join(",")];
		if (dryRun) cmd.push("--dry-run");
		const r = spawnSync("npx", cmd, { stdio: "inherit" });
		if (r.status !== 0) {
			console.error(`✗ 同步失败（exit ${r.status}），未记录状态。`);
			process.exitCode = 1;
			continue;
		}
		if (dryRun) continue;
		const entry = state[post.slug] ?? { hash: post.hash, platforms: {} };
		entry.hash = post.hash;
		for (const pf of platforms) entry.platforms[pf] = today;
		state[post.slug] = entry;
		fs.writeFileSync(STATE_FILE, `${JSON.stringify(state, null, "\t")}\n`);
	}
	if (!dryRun) console.log("\n草稿已创建。请到知乎 / CSDN 检查排版、设置标签与原创声明后发布，并提交 syndicate.json。");
}

const [cmd, ...args] = process.argv.slice(2);
const posts = loadPosts();
if (cmd === "status") status(posts);
else if (cmd === "export") for (const p of pick(posts, args)) console.log(path.relative(ROOT, exportPost(p)));
else if (cmd === "publish") publish(posts, args);
else {
	console.log("用法：pnpm sync:status | pnpm sync:export <slug...|--all> | pnpm sync:publish <slug...> [-p zhihu,csdn] [--dry-run]");
	process.exit(cmd ? 1 : 0);
}
