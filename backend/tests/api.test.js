import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { app } from "../src/app.js";
import { seedUsers } from "../src/scripts/demo.js";
import { User } from "../src/models/index.js";

test("API with an isolated MongoDB database", async (t) => {
  process.env.JWT_SECRET = randomUUID();
  const dbName = "split_bills_test_" + randomUUID().replaceAll("-", "");
  await mongoose.connect(
    process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017",
    { dbName, serverSelectionTimeoutMS: 5000 },
  );
  const server = app.listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    try {
      if (mongoose.connection.name === dbName)
        await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
    }
  });
  await once(server, "listening");
  await t.test("health and CORS for the configured frontend only", async () => {
    const base = "http://127.0.0.1:" + server.address().port;
    const origin = new URL(process.env.CLIENT_URL || "http://localhost:5173").origin;
    const health = await fetch(base + "/health");
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true });
    for (const site of [origin, "https://untrusted.invalid"]) {
      const result = await fetch(base + "/groups", {
        method: "OPTIONS",
        headers: {
          Origin: site,
          "Access-Control-Request-Method": "POST",
          "Access-Control-Request-Headers": "authorization,content-type",
        },
      });
      assert.equal(result.headers.get("access-control-allow-origin"), site === origin ? origin : null);
      if (site === origin) assert.equal(result.status, 204);
    }
  });
  async function request(path, status, token, body) {
    const result = await fetch(
      "http://127.0.0.1:" + server.address().port + path,
      {
        method: body ? "POST" : "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? "Bearer " + token : "",
        },
        body: JSON.stringify(body),
      },
    );
    const data = await result.json();
    assert.equal(
      result.status,
      status,
      path + " " + (data.message || result.status),
    );
    assert.ok(!JSON.stringify(data).includes("passwordHash"));
    if (status >= 400) assert.ok(data.message);
    return data;
  }
  const login = (name, password = "Demo@123", status = 200) =>
    request("/auth/login", status, null, {
      email: name + "@example.com",
      password,
    });
  await t.test(
    "seed twice, authenticate and reject invalid credentials",
    async () => {
      await seedUsers();
      await seedUsers();
      assert.equal(await User.countDocuments(), 3);
      await login("adarsh", "wrong", 401);
      await request("/auth/login", 400, null, { email: {}, password: "bad" });
      await request("/users", 401);
      await request("/groups", 401, "invalid");
    },
  );
  const { token, user } = await login("adarsh");
  const muskan = await login("muskan");
  const pragya = await login("pragya");
  const a = user._id,
    b = muskan.user._id,
    c = pragya.user._id;
  const absent = new mongoose.Types.ObjectId().toString();
  assert.equal(jwt.verify(token, process.env.JWT_SECRET).sub, a);
  assert.equal(jwt.verify(token, process.env.JWT_SECRET).exp > 0, true);
  assert.equal((await request("/users", 200, token)).length, 3);
  const create = (memberIds, status = 201) =>
    request("/groups", status, token, { name: " Trip ", memberIds });
  await t.test("group input, deduplication and membership", async () => {
    for (const ids of [[], [a, a], ["bad"], [absent], [null]])
      await create(ids, 400);
    const group = await create([b, b, a]);
    assert.deepEqual(
      group.members.map((person) => person._id),
      [a, b],
    );
    assert.equal(group.name, "Trip");
    const url = "/groups/" + group._id;
    assert.equal((await request("/groups", 200, pragya.token)).length, 0);
    await request(url, 403, pragya.token);
    await request(url + "/expenses", 403, pragya.token, {});
    await request(url + "/settlements", 403, pragya.token, {});
    await request(url + "/expenses", 400, token, {
      paidBy: c,
      description: "Tea",
      amount: 100,
    });
    await request(url + "/settlements", 400, token, {
      fromUserId: b,
      toUserId: c,
      amount: 1,
    });
    await request("/groups/bad", 400, token);
    await request("/groups/" + absent, 404, token);
  });
  const group = await create([b, c]);
  assert.deepEqual(
    group.members.map((person) => person._id),
    [a, b, c],
  );
  const url = "/groups/" + group._id;
  const read = () => request(url, 200, muskan.token);
  const expense = (amount, status = 201) =>
    request(url + "/expenses", status, token, {
      description: " Lunch ",
      amount,
      paidBy: b,
    });
  await t.test("validation, historical shares and ordering", async () => {
    for (const amount of [undefined, null, "100", 99, -1, 100.5, 10000001])
      await expense(amount, 400);
    const first = await expense(10000);
    assert.deepEqual(
      first.shares.map((s) => s.amount),
      [3334, 3333, 3333],
    );
    assert.equal(first.createdBy, a);
    const second = await expense(100);
    const data = await read();
    assert.deepEqual(
      data.expenses.map((e) => e._id),
      [second._id, first._id],
    );
    assert.deepEqual(
      data.balances.map((row) => row.amount),
      [-3368, 6734, -3366],
    );
  });
  await t.test(
    "only debt reducing payments, partial and full settlement",
    async () => {
      const pay = (fromUserId, toUserId, amount, status = 400) =>
        request(url + "/settlements", status, token, {
          fromUserId,
          toUserId,
          amount,
        });
      for (const amount of [0, -1, 1.2, "1", 3369]) await pay(a, b, amount);
      await pay(a, a, 1);
      await pay(b, a, 1);
      await pay(a, b, 1, 201);
      const current = await read();
      assert.deepEqual(
        current.balances.map((row) => row.amount),
        [-3367, 6733, -3366],
      );
      for (const payment of current.suggestions)
        await request(url + "/settlements", 201, token, payment);
      const final = await read();
      assert.deepEqual(
        final.balances.map((row) => row.amount),
        [0, 0, 0],
      );
      assert.equal(final.settlements.length, 3);
      assert.deepEqual(final.suggestions, []);
      await pay(a, b, 1);
    },
  );
  await t.test("credit limit and simultaneous repayment attempts", async () => {
    await expense(300);
    await request(url + "/expenses", 201, token, {
      paidBy: a,
      amount: 300,
      description: "Taxi",
    });
    // Two creditors are each owed 100. The debtor owes 200 in total.
    const payment = { fromUserId: c, toUserId: a, amount: 101 };
    await request(url + "/settlements", 400, token, payment);
    const send = () =>
      fetch(
        "http://127.0.0.1:" + server.address().port + url + "/settlements",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify({ ...payment, amount: 100 }),
        },
      );
    const attempts = await Promise.all([send(), send()]);
    assert.equal(
      attempts.filter((response) => response.status === 201).length,
      1,
    );
    assert.ok(
      attempts.some((response) => [400, 409].includes(response.status)),
    );
    assert.deepEqual(
      (await read()).balances.map((row) => row.amount),
      [0, 100, -100],
    );
  });
});
