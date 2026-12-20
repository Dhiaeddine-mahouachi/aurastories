import { describe, it, expect, vi, afterEach } from "vitest";
import { money } from "../../src/board";
import { link } from "../../src/market";
import { generate } from "../../src/story";
import type { Env } from "../../src/env";
afterEach(() => vi.unstubAllGlobals());
describe("market safety", () => {
  it("rejects malformed amounts and unsafe links", () => {
    for (const s of ["0", "-1", "1e8", "1.1", "999999999"])
      expect(() => money(s)).toThrow();
    for (const s of [
      "javascript:alert(1)",
      "http://example.org",
      "https://user@example.org",
    ])
      expect(() => link(s)).toThrow();
    expect(money("500")).toBe(500);
  });
  const form = new FormData();
  for (const k of ["audience", "tone", "objective", "platform"]) form.set(k, k);
  const setup = (quota = true) => {
    const stmt = {
      bind: vi.fn().mockReturnThis(),
      first: async () => (quota ? { id: 1 } : null),
      run: vi.fn(),
    };
    const env = {
      STORY_AI: "enabled",
      OPENAI_API_KEY: "mock",
      DB: { prepare: () => stmt },
    } as unknown as Env;
    return { stmt, env };
  };
  it("requires enablement, complete direction and available quota before fetch", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await expect(generate({} as Env, "u", {}, form)).rejects.toMatchObject({
      status: 503,
    });
    await expect(
      generate(setup().env, "u", {}, new FormData()),
    ).rejects.toMatchObject({ status: 422 });
    await expect(
      generate(setup(false).env, "u", {}, form),
    ).rejects.toMatchObject({ status: 429 });
    expect(fetch).not.toHaveBeenCalled();
  });
  it("accounts for usage and rejects incomplete output", async () => {
    const { env, stmt } = setup();
    const reply = (content: string) =>
      Response.json({
        choices: [{ finish_reason: "stop", message: { content } }],
        usage: { prompt_tokens: 50, completion_tokens: 70 },
      });
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(reply("Concept Hooks Scenes Shots"))
        .mockResolvedValueOnce(reply("incomplete")),
    );
    expect(await generate(env, "u", {}, form)).toContain("Shots");
    const request = vi.mocked(fetch).mock.calls[0]![1]!;
    expect(JSON.parse(String(request.body))).toMatchObject({
      model: "gpt-6-luna",
      store: false,
      max_completion_tokens: 1200,
      reasoning_effort: "none",
    });
    expect(stmt.bind).toHaveBeenCalledWith(50, 70, "ok", 1);
    await expect(generate(env, "u", {}, form)).rejects.toMatchObject({
      status: 502,
    });
    expect(stmt.bind).toHaveBeenCalledWith(50, 70, "invalid_output", 1);
  });
});

import { deliverMail } from "../../src/mail";
it("uses stable mail keys and marks only successful deliveries", async () => {
  const stmt = {
    bind: vi.fn().mockReturnThis(),
    all: async () => ({
      results: [{ id: 1, event: "accepted", recipient: "creator" }],
    }),
    first: async () => ({ email: "fixture@example.org" }),
    run: vi.fn(),
  };
  const env = {
    APP_ENV: "test",
    NOTIFY_EMAIL_ENABLED: "true",
    RESEND_API_KEY: "mock",
    DB: { prepare: () => stmt },
  } as unknown as Env;
  const provider = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", provider);
  await deliverMail({ ...env, NOTIFY_EMAIL_ENABLED: "false" });
  expect(provider).not.toHaveBeenCalled();
  await deliverMail(env);
  expect(stmt.run).not.toHaveBeenCalled();
  await deliverMail(env);
  expect(stmt.run).toHaveBeenCalledTimes(1);
  for (const call of provider.mock.calls)
    expect(call[1].headers["idempotency-key"]).toBe("market-test-1");
});

it("routes only to the selected Ollama provider and normalizes usage", async () => {
  const stmt = {
    bind: vi.fn().mockReturnThis(),
    first: async () => ({ id: 2 }),
    run: vi.fn(),
  };
  const env = {
    STORY_PROVIDER: "ollama",
    STORY_AI: "enabled",
    OPENAI_API_KEY: "unused",
    DB: { prepare: () => stmt },
  } as unknown as Env;
  const f = new FormData();
  for (const key of ["tone", "objective", "platform", "audience"])
    f.set(key, key);
  const send = vi.fn().mockResolvedValueOnce(
    Response.json({
      done: true,
      done_reason: "stop",
      message: { content: "Concept Hooks Scenes Shots" },
      prompt_eval_count: 73,
      eval_count: 99,
    }),
  );
  vi.stubGlobal("fetch", send);
  await expect(generate(env, "u", {}, f)).rejects.toMatchObject({
    status: 503,
  });
  expect(send).not.toHaveBeenCalled();
  env.OLLAMA_API_KEY = "mock";
  await expect(generate(env, "u", {}, f)).resolves.toContain("Scenes");
  expect(send.mock.calls[0]![0]).toBe("https://ollama.com/api/chat");
  expect(send.mock.calls[0]![1].headers.authorization).toBe("Bearer mock");
  expect(JSON.parse(send.mock.calls[0]![1].body)).toMatchObject({
    model: "gpt-oss:20b",
    stream: false,
    options: { num_predict: 1200 },
  });
  expect(stmt.bind).toHaveBeenCalledWith("ollama", "gpt-oss:20b", "u", "u");
  expect(stmt.bind).toHaveBeenCalledWith(73, 99, "ok", 2);
});

it("uses the native Workers AI binding with no API keys and records usage", async () => {
  const stmt = {
    bind: vi.fn().mockReturnThis(),
    first: async () => ({ id: 3 }),
    run: vi.fn(),
  };
  const env = {
    STORY_PROVIDER: "cloudflare",
    STORY_AI: "enabled",
    DB: { prepare: () => stmt },
  } as unknown as Env;
  const f = new FormData();
  for (const key of ["tone", "objective", "platform", "audience"])
    f.set(key, key);
  const outgoing = vi.fn();
  vi.stubGlobal("fetch", outgoing);
  await expect(generate(env, "u", {}, f)).rejects.toMatchObject({
    status: 503,
  });
  const run = vi
    .fn()
    .mockResolvedValueOnce({
      response: "Concept Hooks Scenes Shots",
      usage: { prompt_tokens: 20, completion_tokens: 87 },
    })
    .mockResolvedValueOnce({
      response: "Concept Hooks Scenes Shots",
      usage: { completion_tokens: 1200 },
    });
  env.AI = { run } as unknown as Ai;
  await expect(generate(env, "u", {}, f)).resolves.toContain("Scenes");
  expect(run).toHaveBeenCalledWith(
    "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    expect.objectContaining({ stream: false, max_tokens: 1200 }),
  );
  expect(stmt.bind).toHaveBeenCalledWith(20, 87, "ok", 3);
  await expect(generate(env, "u", {}, f)).rejects.toMatchObject({
    status: 502,
  });
  expect(outgoing).not.toHaveBeenCalled();
});
