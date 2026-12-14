import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { resolve } from "node:path";
let server;
let base;
let output = "";
before(
  async () => {
    const probe = createServer();
    await new Promise((resolve) => probe.listen(0, "127.0.0.1", resolve));
    const port = probe.address().port;
    await new Promise((resolve) => probe.close(resolve));
    base = "http://127.0.0.1:" + port;
    server = spawn(
      process.execPath,
      [
        resolve("node_modules/next/dist/bin/next"),
        "start",
        "-p",
        String(port),
        "-H",
        "127.0.0.1",
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    server.stdout.on("data", (value) => {
      output += value;
    });
    server.stderr.on("data", (value) => {
      output += value;
    });
    const deadline = Date.now() + 45000;
    while (Date.now() < deadline) {
      try {
        const response = await fetch(base);
        if (response.ok) return;
      } catch {}
      if (server.exitCode !== null) throw new Error(output);
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    throw new Error("Next.js did not start: " + output);
  },
  { timeout: 50000 },
);
after(async () => {
  if (server && server.exitCode === null) {
    const ended = new Promise((resolve) => server.once("exit", resolve));
    server.kill();
    await ended;
  }
});
test("school homepage exposes only teacher, parent and student login links", async () => {
  const response = await fetch(base);
  assert.equal(response.status, 200);
  const html = await response.text();
  for (const role of ["teacher", "parent", "student"])
    assert.ok(html.includes('href="/' + role + '/login"'));
  assert.ok(!html.includes('href="/admin/login"'));
  assert.ok(html.includes("A space for everyone."));
});
test("all four category login routes render real credential forms", async () => {
  for (const role of ["teacher", "parent", "student", "admin"]) {
    const response = await fetch(base + "/" + role + "/login");
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.ok(html.includes('name="email"'));
    assert.ok(html.includes('name="password"'));
    assert.ok(html.includes("Contact your school administrator"));
  }
});
test("protected staff route initially exposes no private staff content", async () => {
  const response = await fetch(base + "/admin/staff");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.ok(html.includes('aria-label="Loading staff directory"'));
  assert.ok(!html.includes('name="firstName"'));
});
test("protected pages render skeletons for their own content", async () => {
  const pages = [
    ...["admin", "teacher", "parent", "student"].flatMap((portal) => [
      [`/${portal}/dashboard`, "Loading dashboard"],
      [`/${portal}/profile`, "Loading profile"],
    ]),
    ["/admin/recovery", "Loading account recovery"],
    ["/admin/staff/teacher/example", "Loading staff account"],
  ];
  for (const [path, label] of pages) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    assert.ok((await response.text()).includes(`aria-label="${label}"`), path);
  }
});
test("secure account setup renders without embedding an account token", async () => {
  const response = await fetch(base + "/account/setup");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.ok(html.includes("Secure account access"));
  assert.ok(!html.includes("GMAIL_CLIENT_SECRET"));
});
test("public illustration and compiled Tailwind styles are served", async () => {
  assert.equal((await fetch(base + "/school-campus.svg")).status, 200);
  const html = await (await fetch(base)).text();
  const css = [...html.matchAll(/href="([^"]+\.css[^"]*)"/g)].map(
    (match) => match[1],
  );
  assert.ok(css.length > 0);
  for (const path of css)
    assert.equal((await fetch(new URL(path, base))).status, 200);
});
