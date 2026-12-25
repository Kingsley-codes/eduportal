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
test("parent signup is public and links are reachable from parent sign in", async () => {
  const signup = await fetch(base + "/parent/signup");
  assert.equal(signup.status, 200);
  const form = await signup.text();
  assert.ok(form.includes("Create a parent account"));
  assert.ok(form.includes('name="confirmation"'));
  const login = await fetch(base + "/parent/login");
  assert.ok((await login.text()).includes('href="/parent/signup"'));
});
test("student registration and account status pages are public and reachable", async () => {
  for (const [path, title] of [
    ["/student/register", "Student registration"],
    ["/student/application", "Check account status"],
  ]) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.ok(html.includes(title), path);
    if (path === "/student/register") {
      assert.ok(html.includes('name="contact-name"'));
      assert.ok(html.includes('name="contact-phone"'));
      assert.ok(html.includes('name="contact-address"'));
      assert.ok(html.includes("Add a second emergency contact"));
      const relationship = html.match(/<select[^>]+name="contact-relationship"[^>]*>(.*?)<\/select>/s);
      assert.ok(relationship);
      assert.deepEqual(
        [...relationship[1].matchAll(/<option value="([^"]+)"/g)].map((option) => option[1]),
        ["father", "mother", "sibling", "guardian"],
      );
      assert.ok(!html.includes('name="guardian-name"'));
      assert.ok(!html.includes('name="second-contact-name"'));
    }
  }
  const login = await fetch(base + "/student/login");
  const html = await login.text();
  assert.ok(html.includes('href="/student/register"'));
  assert.ok(html.includes('href="/student/application"'));
});
test("protected pages render skeletons for their own content", async () => {
  const pages = [
    ...["admin", "teacher", "parent", "student"].flatMap((portal) => [
      [`/${portal}/dashboard`, "Loading dashboard"],
      [`/${portal}/profile`, "Loading profile"],
    ]),
    ["/admin/recovery", "Loading account recovery"],
    ["/admin/students", "Loading staff directory"],
    ["/admin/parents", "Loading staff directory"],
    ["/parent/children", "Loading dashboard"],
    ["/parent/communication", "Loading dashboard"],
    ["/admin/academics", "Loading dashboard"],
    ["/admin/audit", "Loading dashboard"],
    ["/admin/fees", "Loading dashboard"],
    ["/admin/fees/assessments", "Loading dashboard"],
    ["/admin/sessions", "Loading dashboard"],
    ["/admin/settings", "Loading dashboard"],
    ["/admin/reports", "Loading dashboard"],
    ["/teacher/assignments", "Loading dashboard"],
    ...[
      "class/dashboard",
      "class/roster",
      "class/subjects",
      "class/family-links",
      "class/attendance",
      "class/coursework",
      "class/reports",
      "class/promotions",
      "class/communication",
      "class/notes",
      "subject/dashboard",
      "subject/roster",
      "subject/attendance",
      "subject/assignments",
      "subject/coursework",
      "subject/notes",
    ].map((path) => [`/teacher/${path}`, "Loading dashboard"]),
    ["/teacher/subject/profile", "Loading profile"],
    ["/student/fees", "Loading dashboard"],
    ["/student/subjects", "Loading dashboard"],
    ["/student/coursework", "Loading dashboard"],
    ["/parent/fees", "Loading dashboard"],
  ];
  for (const [path, label] of pages) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    assert.ok((await response.text()).includes(`aria-label="${label}"`), path);
  }
});
test("subject teaching has no class-only activity pages", async () => {
  for (const activity of ["subjects", "family-links", "reports", "promotions", "communication"]) {
    const response = await fetch(`${base}/teacher/subject/${activity}`);
    assert.equal(response.status, 404, activity);
  }
});
test("assignment creation is a subject-teacher activity", async () => {
  const response = await fetch(`${base}/teacher/class/assignments`);
  assert.equal(response.status, 404);
});
test("staff details no longer have a standalone edit route", async () => {
  for (const category of ["teacher", "admin"]) {
    const response = await fetch(`${base}/admin/staff/${category}/example`);
    assert.equal(response.status, 404, category);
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
