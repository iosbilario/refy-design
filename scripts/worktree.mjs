#!/usr/bin/env node
// Worktrees ficam fora da pasta que guarda o repo. Agentes criavam `git worktree add ../<repo>-<x>`
// ao lado do repo e nunca apagavam; a pasta enchia de cópias. Este script é o único jeito
// combinado de criar e limpar worktree.
//
//   node scripts/worktree.mjs add <nome> [<ref>]   cria em $REFY_WORKTREES/<nome> (branch nova <nome> a partir de <ref>, padrão HEAD;
//                                                  se <nome> já é branch, faz checkout dela)
//   node scripts/worktree.mjs list                 lista e marca o que está fora do lugar
//   node scripts/worktree.mjs prune [--dry-run]    apaga worktree limpo cujo HEAD já está no remoto
//   node scripts/worktree.mjs check                falha se existe worktree ao lado do repo
//
// Pasta padrão: ~/Library/Caches/<repo>-worktrees no Mac, <tmpdir>/<repo>-worktrees no resto
// (<repo> é o nome da pasta do repositório).
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, rmSync, symlinkSync, unlinkSync } from "node:fs";
import { homedir, platform, tmpdir } from "node:os";
import { basename, dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const git = (args, cwd = repo) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const tryGit = (args, cwd) => { try { return git(args, cwd); } catch { return null; } };
// Nome da pasta do repositório principal, também quando o script roda de dentro de um worktree.
const folder = `${basename(dirname(resolve(repo, git(["rev-parse", "--git-common-dir"]))))}-worktrees`;
const base = process.env.REFY_WORKTREES
  || (platform() === "darwin" ? join(homedir(), "Library", "Caches", folder) : join(tmpdir(), folder));

function worktrees() {
  const out = [];
  let cur = null;
  for (const line of git(["worktree", "list", "--porcelain"]).split("\n")) {
    if (line.startsWith("worktree ")) out.push(cur = { path: line.slice(9) });
    else if (line.startsWith("branch ")) cur.branch = line.slice(7).replace("refs/heads/", "");
    else if (line === "detached") cur.detached = true;
    else if (line.startsWith("prunable")) cur.prunable = true;
  }
  return out.filter((w) => resolve(w.path) !== repo);
}

// Ao lado do repo (ex.: ../<repo>-site) é o lugar errado.
const misplaced = (w) => resolve(dirname(w.path)) === resolve(dirname(repo));

// Sem nada a perder: nenhuma mudança rastreada, nenhum arquivo novo fora de saída de build,
// e o HEAD contido em alguma branch do remoto.
const BUILD_OUTPUT = /(^|\/)(dist|dist-site|storybook-static|node_modules|\.turbo|test-results|playwright-report)\/?$/;
function safety(w) {
  if (w.prunable || !existsSync(w.path)) return { safe: true, why: "pasta já não existe" };
  const status = tryGit(["status", "--porcelain", "--untracked-files=normal"], w.path);
  if (status === null) return { safe: false, why: "git status falhou" };
  const dirty = status.split("\n").filter(Boolean).filter((l) => !(l.startsWith("?? ") && BUILD_OUTPUT.test(l.slice(3))));
  if (dirty.length) return { safe: false, why: `${dirty.length} mudança(s) não commitada(s)` };
  if (tryGit(["stash", "list"], w.path)) return { safe: false, why: "stash no repo (confira antes)" };
  const remotes = tryGit(["branch", "-r", "--contains", "HEAD"], w.path);
  if (!remotes) return { safe: false, why: "HEAD não está em nenhuma branch do remoto" };
  return { safe: true, why: "limpo e no remoto" };
}

const [cmd = "list", ...rest] = process.argv.slice(2);

if (cmd === "add") {
  const [name, ref = "HEAD"] = rest;
  if (!name) throw Error("uso: node scripts/worktree.mjs add <nome> [<ref>]");
  const path = join(base, name.replace(/[\\/]/g, "-"));
  mkdirSync(base, { recursive: true });
  const exists = tryGit(["rev-parse", "--verify", "-q", `refs/heads/${name}`]);
  git(exists ? ["worktree", "add", path, name] : ["worktree", "add", "-b", name, path, ref]);
  if (existsSync(join(repo, "node_modules")) && !existsSync(join(path, "node_modules"))) symlinkSync(join(repo, "node_modules"), join(path, "node_modules"), "dir");
  console.log(path);
} else if (cmd === "list" || cmd === "check") {
  const all = worktrees();
  for (const w of all) console.log(`${misplaced(w) ? "FORA DO LUGAR " : ""}${w.path} [${w.branch ?? "detached"}] ${safety(w).why}`);
  const bad = all.filter(misplaced);
  if (cmd === "check" && bad.length) {
    console.error(`\n${bad.length} worktree(s) ao lado do repo. Rode: node scripts/worktree.mjs prune`);
    process.exit(1);
  }
} else if (cmd === "prune") {
  const dry = rest.includes("--dry-run");
  for (const w of worktrees()) {
    const s = safety(w);
    if (!s.safe) { console.log(`fica: ${w.path} (${s.why})`); continue; }
    console.log(`${dry ? "apagaria" : "apaga"}: ${w.path} (${s.why})`);
    if (dry) continue;
    if (existsSync(w.path)) {
      // node_modules de link não deve seguir para o repo principal.
      const nm = join(w.path, "node_modules");
      if (existsSync(nm) && lstatSync(nm).isSymbolicLink()) unlinkSync(nm);
      if (!tryGit(["worktree", "remove", "--force", w.path])) rmSync(w.path, { recursive: true, force: true });
    }
  }
  git(["worktree", "prune"]);
} else {
  throw Error(`comando desconhecido: ${cmd} (add, list, prune, check)`);
}
