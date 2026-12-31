import fs from "fs";
import { request } from "graphql-request";
import fetchTop100 from "../src/top-100";
import tokens from "../src/tokens/nexdex-top-100.json";

jest.mock("graphql-request", () => ({
  ...jest.requireActual<typeof import("graphql-request")>("graphql-request"),
  request: jest.fn(),
}));

const query = request as jest.Mock;
const [first, second] = tokens;
const trades = (...currencies: typeof tokens) => ({
  ethereum: { dexTrades: currencies.map((baseCurrency) => ({ baseCurrency })) },
});

beforeEach(() => {
  jest.spyOn(fs, "writeFileSync").mockImplementation(() => {});
  jest.spyOn(console, "info").mockImplementation(() => {});
  query.mockReset();
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it("reports the original request failure and leaves the source alone", async () => {
  const failure = new Error("Service unavailable");
  query.mockRejectedValueOnce(failure);
  await expect(fetchTop100()).rejects.toBe(failure);
  expect(fs.writeFileSync).not.toHaveBeenCalled();
});

it.each([
  ["empty result", trades()],
  ["oversized name", trades({ ...first, name: "a".repeat(10000) })],
  ["duplicate address", trades(first, { ...second, address: first.address.toLowerCase() })],
  ["duplicate name", trades(first, { ...second, name: first.name.toUpperCase() })],
])("keeps the last good list on %s", async (_, response) => {
  query.mockResolvedValueOnce(response);
  await expect(fetchTop100()).rejects.toThrow();
  expect(fs.writeFileSync).not.toHaveBeenCalled();
});

it("requests exactly 30 days even in March and saves a valid result", async () => {
  jest.useFakeTimers("modern");
  jest.setSystemTime(new Date("2023-03-31T12:00:00Z"));
  query.mockResolvedValueOnce(trades(first));
  await fetchTop100();
  expect(query.mock.calls[0][2]).toMatchObject({
    from: "2023-03-01T12:00:00.000Z",
    till: "2023-03-31T12:00:00.000Z",
  });
  expect(fs.writeFileSync).toHaveBeenCalledWith(
    expect.stringMatching(/nexdex-top-100\.json$/),
    JSON.stringify([{ ...first, chainId: 56 }], null, 2)
  );
});

it("loads the Top 100 module in CI outside GitHub Actions", () => {
  const env = process.env;
  try {
    process.env = { ...env, CI: "true" };
    delete process.env.GITHUB_WORKSPACE;
    jest.resetModules();
    expect(() => jest.requireActual("../src/top-100")).not.toThrow();
  } finally {
    process.env = env;
  }
});

it("keeps distinct schema-valid names and symbols when punctuation matters", async () => {
  const a = { ...first, name: "A-B", symbol: "A-B" };
  const b = { ...second, name: "AB", symbol: "AB" };
  query.mockResolvedValueOnce(trades(a, b));
  await fetchTop100();
  expect(fs.writeFileSync).toHaveBeenCalledWith(
    expect.stringMatching(/nexdex-top-100\.json$/),
    JSON.stringify(
      [a, b].map((token) => ({ ...token, chainId: 56 })),
      null,
      2
    )
  );
});

it("refreshes available logos on each fetch", async () => {
  query.mockResolvedValue(trades(first));
  await fetchTop100();
  expect(fs.writeFileSync).toHaveBeenLastCalledWith(expect.any(String), expect.stringContaining(first.logoURI));
  jest.spyOn(fs, "readdirSync").mockReturnValueOnce([]);
  await fetchTop100();
  expect(fs.writeFileSync).toHaveBeenLastCalledWith(
    expect.any(String),
    expect.stringContaining(`https://assets.trustwalletapp.com/blockchains/smartchain/assets/${first.address}/logo.png`)
  );
});
