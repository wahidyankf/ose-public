// Shared contract for the scheduled test-deploy workflows. Each one runs the quick, integration and
// e2e lanes of its projects, then asks ose-private to deploy production with a workflow dispatch.
// The reader is text-based, like scripts/workflow-language-lanes.test.mjs: no YAML dependency, and
// every assertion is a line or block match. This file is a helper, not a test: the two *.test.mjs
// files import it and stay thin.
import { strict as assert } from "node:assert";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WORKFLOWS_DIR = ".github/workflows";
const JOB_HEADER = /^ {2}([a-z][a-z0-9-]*):\s*$/;

export const DISPATCH_REPO = "wahidyankf/ose-private";
export const DISPATCH_ENVIRONMENT = "ayokoding-prod-dispatch";
export const DISPATCH_TOKEN = "OSE_PRIVATE_DEPLOY_DISPATCH_TOKEN";
export const MISSING_TOKEN_MESSAGE = "dispatch token not configured; nothing requested";
// The one env: line that hands the token to a job, shaped NAME: ${{ secrets.<token> }}.
const TOKEN_LINE = new RegExp(`^ +([A-Za-z_][A-Za-z0-9_]*): \\$\\{\\{ secrets\\.${DISPATCH_TOKEN} \\}\\}$`);

const indentOf = (line) => /^ */.exec(line)[0].length;
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A scalar with its trailing comment and any surrounding quotes removed.
function value(raw) {
  return raw
    .replace(/\s+#.*$/, "")
    .trim()
    .replace(/^(["'])(.*)\1$/, "$2");
}

// Reads a workflow file relative to the repository root; a missing file fails as an assertion.
export function readWorkflow(relPath) {
  const file = path.join(REPO_ROOT, relPath);
  assert.ok(existsSync(file), `${relPath} does not exist`);
  return readFileSync(file, "utf8");
}

// The lines under a column-0 key such as on: or jobs:; null when the file has no such key.
export function topBlock(text, key) {
  const all = text.split("\n");
  const start = all.indexOf(`${key}:`);
  if (start === -1) return null;
  const block = [];
  for (const line of all.slice(start + 1)) {
    if (/^[^\s#]/.test(line)) break;
    block.push(line);
  }
  return block;
}

// The scalar key: value pairs written at one indent, as an object.
export function mapping(lines, indent) {
  const pairs = {};
  for (const line of lines ?? []) {
    const m = /^( *)([A-Za-z_][\w-]*):(.*)$/.exec(line);
    if (m && m[1].length === indent) pairs[m[2]] = value(m[3]);
  }
  return pairs;
}

// The job ids under jobs:, in file order.
export function jobIds(text) {
  return (topBlock(text, "jobs") ?? []).map((line) => JOB_HEADER.exec(line)?.[1]).filter(Boolean);
}

// The lines of one job; null when no job has that id.
export function jobLines(text, id) {
  const jobs = topBlock(text, "jobs") ?? [];
  const headers = jobs.flatMap((line, at) => {
    const m = JOB_HEADER.exec(line);
    return m ? [{ id: m[1], at }] : [];
  });
  const k = headers.findIndex((h) => h.id === id);
  if (k === -1) return null;
  const end = k + 1 < headers.length ? headers[k + 1].at : jobs.length;
  return jobs.slice(headers[k].at + 1, end);
}

// The lines of one job, failing as an assertion when the job is missing.
export function requireJob(text, id) {
  const lines = jobLines(text, id);
  assert.ok(lines, `job "${id}" is missing`);
  return lines;
}

// The needs: list of a job as ids; [] when the job declares none.
export function needsOf(lines) {
  const at = lines.findIndex((line) => /^ {4}needs:/.test(line));
  if (at === -1) return [];
  const inline = value(lines[at].replace(/^ {4}needs:/, ""));
  if (inline) {
    return inline
      .replace(/^\[|\]$/g, "")
      .split(",")
      .map((item) => value(item))
      .filter(Boolean);
  }
  const ids = [];
  for (const line of lines.slice(at + 1)) {
    if (line.trim() === "") continue;
    const item = /^ {6}- +(\S+)\s*$/.exec(line);
    if (!item) break;
    ids.push(value(item[1]));
  }
  return ids;
}

// The script of every run: step in a job, in order. A block scalar keeps its indented body.
export function runScripts(lines) {
  const scripts = [];
  lines.forEach((line, k) => {
    const m = /^( *)(?:- +)?run:\s*(.*)$/.exec(line);
    if (!m) return;
    const base = m[1].length;
    if (!/^[|>][-+]?$/.test(m[2].trim())) {
      scripts.push(m[2]);
      return;
    }
    const body = [];
    for (const next of lines.slice(k + 1)) {
      if (next.trim() !== "" && indentOf(next) <= base) break;
      body.push(next);
    }
    scripts.push(body.join("\n"));
  });
  return scripts;
}

// Each shell command in the scripts, with backslash line continuations joined.
export function commandsOf(scripts) {
  const commands = [];
  let current = "";
  for (const raw of scripts.join("\n").split("\n")) {
    const line = raw.trim();
    if (line.endsWith("\\")) {
      current += `${line.slice(0, -1)} `;
      continue;
    }
    current += line;
    if (current.trim() !== "") commands.push(current.trim());
    current = "";
  }
  if (current.trim() !== "") commands.push(current.trim());
  return commands;
}

// The nearest earlier non-blank line indented less than the given line.
function parentOf(lines, at) {
  for (let k = at - 1; k >= 0; k--) {
    if (lines[k].trim() !== "" && indentOf(lines[k]) < indentOf(lines[at])) return lines[k];
  }
  return "";
}

// Every NAME: value mapping whose parent is an env: key, with the line it came from.
export function envEntries(lines) {
  return lines.flatMap((line, at) => {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*):(.*)$/.exec(line);
    if (!m || !/^\s*env:\s*$/.test(parentOf(lines, at))) return [];
    return [{ name: m[1], value: value(m[2]), line }];
  });
}

// The single line that references the dispatch token, which must be a NAME: env: mapping.
function tokenReference(text) {
  const refs = text.split("\n").filter((line) => line.includes(`secrets.${DISPATCH_TOKEN}`));
  assert.equal(refs.length, 1, `expected one reference to secrets.${DISPATCH_TOKEN}, found ${refs.length}`);
  assert.match(refs[0], TOKEN_LINE, "the token reference is not a NAME: env: mapping in the required shape");
  return refs[0];
}

// The environment variable name under which the job reads the token.
function tokenVariable(text) {
  return TOKEN_LINE.exec(tokenReference(text))[1];
}

// The run: scripts of deploy-request, joined.
function deployScript(text) {
  return runScripts(requireJob(text, "deploy-request")).join("\n");
}

// Registers the contract every scheduled test-deploy workflow meets. Each case is one assertion.
export function defineDeployRequestContract(spec) {
  const { workflowPath, cron, dispatchTarget, concurrencyGroup, projects } = spec;
  const stem = path.basename(workflowPath, ".yml");
  // The integration lane names the first project unless the spec names its own list.
  const integrationProjects = spec.integrationProjects ?? [projects[0]];
  const read = () => readWorkflow(workflowPath);
  const job = (id) => requireJob(read(), id);
  const onBlock = () => {
    const block = topBlock(read(), "on");
    assert.ok(block, "no top-level on: block");
    return block;
  };
  const runMany = (id, target, expected) => {
    const commands = commandsOf(runScripts(job(id))).filter((command) => /\brun-many\b/.test(command));
    const command = commands.find((c) => new RegExp(`(?:-t|--targets)[= ]${escapeRe(target)}(?=\\s|$)`).test(c));
    assert.ok(command, `${id} runs no nx run-many -t ${target}`);
    assert.ok(command.includes("./hippo run"), `${id}: the ${target} run is not behind ./hippo run`);
    assert.match(command, /--parallel[= ]1(?=\s|$)/, `${id}: the ${target} run does not pass --parallel=1`);
    const projectsArg = /--projects[= ](\S+)/.exec(command);
    assert.ok(projectsArg, `${id}: the ${target} run names no --projects`);
    assert.deepEqual(
      projectsArg[1].split(",").sort(),
      [...expected].sort(),
      `${id}: the ${target} run has the wrong projects`,
    );
  };

  describe(stem, () => {
    test("the workflow file exists", () => {
      assert.ok(existsSync(path.join(REPO_ROOT, workflowPath)), `${workflowPath} does not exist`);
    });

    test("its name: equals the file name stem", () => {
      const name = /^name:(.*)$/m.exec(read());
      assert.ok(name, "no top-level name: key");
      assert.equal(value(name[1]), stem);
    });

    test("triggers are exactly schedule and workflow_dispatch", () => {
      assert.deepEqual(Object.keys(mapping(onBlock(), 2)).sort(), ["schedule", "workflow_dispatch"]);
    });

    test("schedule has exactly one entry, equal to the cron", () => {
      const crons = onBlock().flatMap((line) => {
        const m = /^ {4}- +cron:(.*)$/.exec(line);
        return m ? [value(m[1])] : [];
      });
      assert.deepEqual(crons, [cron]);
    });

    test("workflow_dispatch declares no inputs", () => {
      assert.deepEqual(
        onBlock().filter((line) => /^\s*inputs:/.test(line)),
        [],
      );
    });

    test("no other workflow file declares the same cron", () => {
      const dir = path.join(REPO_ROOT, WORKFLOWS_DIR);
      const own = path.basename(workflowPath);
      const pattern = new RegExp(`cron:\\s*["']?${escapeRe(cron)}["']?(\\s|#|$)`);
      const clashes = readdirSync(dir).filter(
        (file) => file.endsWith(".yml") && file !== own && pattern.test(readFileSync(path.join(dir, file), "utf8")),
      );
      assert.deepEqual(clashes, []);
    });

    test("the guard job is named Branch guard", () => {
      assert.equal(mapping(job("guard"), 4).name, "Branch guard");
    });

    test("the guard reads the ref from an env: mapping, never from run:", () => {
      const guard = job("guard");
      assert.ok(
        envEntries(guard).some((entry) => entry.value === "${{ github.ref }}"),
        "the guard job has no env: mapping of the ref",
      );
      for (const script of runScripts(guard)) {
        assert.doesNotMatch(script, /github\.ref|\$\{\{/, "a run: step interpolates the ref or another expression");
      }
    });

    test("the guard step exits 1 unless the ref is refs/heads/main", () => {
      const guard = job("guard");
      const ref = envEntries(guard).find((entry) => entry.value === "${{ github.ref }}");
      assert.ok(ref, "the guard job has no env: mapping of the ref");
      const script = runScripts(guard).join("\n");
      assert.match(script, new RegExp(`\\$\\{?${ref.name}\\b`), "the guard script never reads the ref variable");
      const comparesMain = script.split("\n").some((line) => line.includes("refs/heads/main") && /!=|\|\|/.test(line));
      assert.ok(comparesMain, "no guard line compares the ref with refs/heads/main");
      assert.match(script, /exit 1\b/, "the guard does not exit 1");
    });

    test("quick needs exactly guard", () => {
      assert.deepEqual(needsOf(job("quick")), ["guard"]);
    });

    test("integration needs exactly quick", () => {
      assert.deepEqual(needsOf(job("integration")), ["quick"]);
    });

    test("e2e needs exactly integration", () => {
      assert.deepEqual(needsOf(job("e2e")), ["integration"]);
    });

    test("deploy-request needs quick, integration and e2e", () => {
      assert.deepEqual(needsOf(job("deploy-request")).sort(), ["e2e", "integration", "quick"]);
    });

    for (const id of ["quick", "integration", "e2e", "deploy-request"]) {
      test(`the ${id} job is named ${id}`, () => {
        assert.equal(mapping(job(id), 4).name, id);
      });
    }

    test("workflow permissions are exactly contents: read", () => {
      assert.deepEqual(mapping(topBlock(read(), "permissions"), 2), { contents: "read" });
    });

    test("the word write appears as no permission value", () => {
      assert.doesNotMatch(read(), /:\s*["']?write/);
    });

    test(`deploy-request carries environment: ${DISPATCH_ENVIRONMENT}`, () => {
      assert.equal(mapping(job("deploy-request"), 4).environment, DISPATCH_ENVIRONMENT);
    });

    test("deploy-request is the only job with an environment key", () => {
      const withEnvironment = jobIds(read()).filter((id) => "environment" in mapping(job(id), 4));
      assert.deepEqual(withEnvironment, ["deploy-request"]);
    });

    test("the deploy-request if: is gated on refs/heads/main", () => {
      assert.match(mapping(job("deploy-request"), 4).if ?? "", /refs\/heads\/main/);
    });

    test("the dispatch token is referenced once, in deploy-request, as an env: mapping value", () => {
      const reference = tokenReference(read());
      assert.ok(job("deploy-request").includes(reference), "the token reference is outside deploy-request");
      assert.ok(
        envEntries(job("deploy-request")).some((entry) => entry.line === reference),
        "the token reference is not an env: mapping value",
      );
    });

    test("the file contains no other secrets. reference", () => {
      const refs = read()
        .split("\n")
        .filter((line) => line.includes("secrets."));
      assert.deepEqual(
        refs.filter((line) => !line.includes(`secrets.${DISPATCH_TOKEN}`)),
        [],
      );
    });

    test("the empty-token check and the exit 0 message come before the first curl", () => {
      const variable = tokenVariable(read());
      const script = deployScript(read());
      const at = script.indexOf("curl");
      assert.notEqual(at, -1, "deploy-request never runs curl");
      const before = script.slice(0, at);
      assert.match(
        before,
        new RegExp(`-z\\s+"?\\$\\{?${variable}\\b`),
        "no -z check of the token before the first curl",
      );
      const message = before.indexOf(MISSING_TOKEN_MESSAGE);
      assert.notEqual(message, -1, `no "${MISSING_TOKEN_MESSAGE}" before the first curl`);
      assert.match(before.slice(message), /exit 0\b/, "the missing-token message does not exit 0");
    });

    test("the dispatch URL names ose-private and the target workflow", () => {
      assert.ok(
        deployScript(read()).includes(`/repos/${DISPATCH_REPO}/actions/workflows/${dispatchTarget}/dispatches`),
        "the dispatch URL is missing or names another repository or target",
      );
    });

    test("the body is built with jq from github.sha and github.run_id into the two inputs", () => {
      const script = deployScript(read());
      assert.match(script, /\bjq\b/);
      assert.match(script, /ose_public_sha"?\s*:/);
      assert.match(script, /ose_public_run_id"?\s*:/);
      const values = envEntries(job("deploy-request")).map((entry) => entry.value);
      assert.ok(values.includes("${{ github.sha }}"), "no env: mapping of github.sha");
      assert.ok(values.includes("${{ github.run_id }}"), "no env: mapping of github.run_id");
    });

    test("the body sets ref main and return_run_details true", () => {
      const script = deployScript(read());
      assert.match(script, /\bref"?\s*:\s*"main"/);
      assert.match(script, /return_run_details"?\s*:\s*true\b/);
    });

    test("the file never names a mode input", () => {
      assert.doesNotMatch(read(), /\bmode\b/);
    });

    test("the success check accepts HTTP 200 and 204 and fails otherwise", () => {
      const script = deployScript(read());
      assert.match(script, /\b200\b/);
      assert.match(script, /\b204\b/);
      assert.match(script, /exit 1\b/);
    });

    test("the workflow never enables shell tracing", () => {
      assert.doesNotMatch(read(), /\bset\s+-[a-zA-Z]*x|xtrace/);
    });

    test("the token variable is never echoed or printed", () => {
      const variable = tokenVariable(read());
      const leaks = read()
        .split("\n")
        .filter((line) => /\b(echo|printf)\b/.test(line) && new RegExp(`\\$\\{?${variable}\\b`).test(line));
      assert.deepEqual(leaks, []);
    });

    test("the Authorization header reaches curl through --config - on stdin, never as an argument", () => {
      const text = read();
      const script = deployScript(text);
      assert.ok(script.includes("--config -"), "curl does not read its config from stdin (--config -)");
      assert.match(script, /Authorization/);
      assert.doesNotMatch(text, /(-H|--header)\s*["']?Authorization/i);
      const variable = tokenVariable(text);
      const leaks = text
        .split("\n")
        .filter((line) => /\bcurl\b/.test(line) && new RegExp(`\\$\\{?${variable}\\b`).test(line));
      assert.deepEqual(leaks, []);
    });

    test("no job calls a reusable workflow", () => {
      assert.doesNotMatch(read(), /uses:\s*\.\/\.github\/workflows\//);
    });

    test("no reusable-workflow text remains", () => {
      assert.doesNotMatch(read(), /_reusable/);
    });

    test(`concurrency group is ${concurrencyGroup}`, () => {
      assert.equal(mapping(topBlock(read(), "concurrency"), 2).group, concurrencyGroup);
    });

    test("concurrency never cancels an in-progress run", () => {
      assert.equal(mapping(topBlock(read(), "concurrency"), 2)["cancel-in-progress"], "false");
    });

    test("quick runs nx run-many -t test:quick for the spec projects, behind ./hippo run with --parallel=1", () => {
      runMany("quick", "test:quick", projects);
    });

    test("integration runs -t test:integration for the spec's integration projects, behind ./hippo run with --parallel=1", () => {
      runMany("integration", "test:integration", integrationProjects);
    });

    test("e2e runs -t test:e2e for the spec projects, behind ./hippo run with --parallel=1", () => {
      runMany("e2e", "test:e2e", projects);
    });
  });
}
