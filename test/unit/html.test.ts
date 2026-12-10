import { describe, expect, it } from "vitest";
import { html, raw, jsonScript, escapeHtml } from "../../src/lib/html";

describe("html templates", () => {
  it("escapes interpolated strings", () => {
    const evil = `<script>alert("x")</script>' onmouseover=\`1\``;
    const out = html`<p title="${evil}">${evil}</p>`.toString();
    expect(out).not.toContain("<script>");
    expect(out).toContain("&lt;script&gt;");
    expect(out).toContain("&quot;");
    expect(out).toContain("&#39;");
    expect(out).toContain("&#96;");
  });
  it("does not double-escape nested templates", () => {
    const inner = html`<b>${"a&b"}</b>`;
    expect(html`<p>${inner}</p>`.toString()).toBe("<p><b>a&amp;b</b></p>");
  });
  it("renders arrays and drops null/undefined/false", () => {
    expect(html`${["<", null, undefined, false, 1]}`.toString()).toBe("&lt;1");
  });
  it("raw passes trusted markup through", () => {
    expect(html`${raw("<i>x</i>")}`.toString()).toBe("<i>x</i>");
  });
  it("jsonScript cannot break out of a script element", () => {
    const s = jsonScript({ a: "</script><script>alert(1)</script>", b: " " }).toString();
    expect(s).not.toMatch(/<\/script/i);
    expect(JSON.parse(s)).toEqual({ a: "</script><script>alert(1)</script>", b: " " });
  });
  it("escapeHtml handles ampersands first", () => {
    expect(escapeHtml("&lt;")).toBe("&amp;lt;");
  });
});
