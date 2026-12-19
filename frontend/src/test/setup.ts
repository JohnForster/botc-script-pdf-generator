import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { afterEach, beforeEach, mock } from "bun:test";

GlobalRegistrator.register({ url: "http://localhost:5173/" });

// Imported after happy-dom is registered: testing-library needs `document`
const { cleanup } = await import("@testing-library/preact");

// Usage logging is a network call in production; tests assert on the mock
export const logUsageMock = mock(() => Promise.resolve());
export const logTransFlagMock = mock(() => Promise.resolve());
mock.module("../utils/logger", () => ({
  logUsage: logUsageMock,
  logTransFlag: logTransFlagMock,
}));

beforeEach(() => {
  // Nothing in the tests should reach the network unless it opts in
  globalThis.fetch = mock(() =>
    Promise.reject(new Error("Unexpected fetch in test")),
  ) as unknown as typeof fetch;
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  document.title = "";
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/");
  logUsageMock.mockClear();
  logTransFlagMock.mockClear();
});
