import { ethers } from "ethers";
import Cookies from "js-cookie";
import { graphql } from "msw";
import PancakeProfileSdk from "./profile-sdk";
import { IPFS_GATEWAY, profileApi, profileSubgraphApi } from "./constants/common";
import { existingAddress1 } from "./mocks/mockAddresses";
import { getErc721Contract, getProfileContract } from "./utils/contractHelpers";
import { server, rest } from "./mocks/server";

jest.mock("./utils/contractHelpers");
jest.mock("js-cookie", () => ({ set: jest.fn(), remove: jest.fn() }));

const sdk = new PancakeProfileSdk();

it.each([null, 42, { name: "unexpected" }])("returns an empty username for %p", async (username) => {
  server.use(rest.get(`${profileApi}/api/users/:address`, (req, res, ctx) => res(ctx.json({ username }))));
  await expect(sdk.getUsername(existingAddress1)).resolves.toBe("");
});

it("preserves long usernames including whitespace and Unicode", async () => {
  const username = " 人🥞 ".repeat(5000);
  server.use(rest.get(`${profileApi}/api/users/:address`, (req, res, ctx) => res(ctx.json({ username }))));
  await expect(sdk.getUsername(existingAddress1)).resolves.toBe(username);
});

it("returns the profile when the browser blocks the preview cookie", async () => {
  (Cookies.set as jest.Mock).mockImplementationOnce(() => {
    throw new Error("Cookies disabled");
  });
  await expect(sdk.getProfile(existingAddress1)).resolves.toMatchObject({
    hasRegistered: true,
    profile: { userId: 123, username: "Cheems", nft: { identifier: "sleepy" } },
  });
});

it.each([42, "ipfs://example/unrecognized.png"])("keeps the profile without a matching image for %p", async (image) => {
  server.use(rest.get(`${IPFS_GATEWAY}/ipfs/:hash/sleepy.json`, (req, res, ctx) => res(ctx.json({ image }))));
  await expect(sdk.getProfile(existingAddress1)).resolves.toMatchObject({
    hasRegistered: true,
    profile: { userId: 123, nft: null },
  });
});

it("finds the same avatar for a lowercase contract address and active token zero", async () => {
  (sdk.profileContract.getUserProfile as jest.Mock).mockResolvedValueOnce([
    123,
    3000,
    2,
    "0xdf7952b35f24acf7fc0487d01c8d5690a60dba07",
    0,
    true,
  ]);
  await expect(sdk.getProfile(existingAddress1)).resolves.toMatchObject({
    profile: { tokenId: 0, nft: { identifier: "sleepy" } },
  });
});

it.each([null, { points: 1 }, { id: 1, campaignId: "12", points: 1 }])(
  "keeps valid achievements around %p",
  async (badRow) => {
    const event = { id: existingAddress1, campaignId: "511080000", points: "0" };
    const points = [
      event,
      { ...event, points: "invalid" },
      { ...event, points: "" },
      { ...event, points: null },
      { ...event, points: "9".repeat(5000) },
      badRow,
      { ...event, points: 200 },
    ];
    server.use(
      graphql.link(profileSubgraphApi).query("getUser", (req, res, ctx) => res(ctx.data({ user: { points } })))
    );
    const achievements = await sdk.getAchievements(existingAddress1);
    expect(achievements.map((achievement) => achievement.points)).toEqual([0, 200]);
  }
);

it("does not return a partial Team when the contract knows a team missing from the SDK", async () => {
  const count = { toNumber: () => 1 };
  (sdk.profileContract.getTeamProfile as jest.Mock).mockResolvedValueOnce(["Unknown", "", count, count, true]);
  await expect(sdk.getTeam(69)).resolves.toBeNull();
});

it("keeps an inactive profile without fetching an avatar or writing a cookie", async () => {
  jest.clearAllMocks();
  (sdk.profileContract.getUserProfile as jest.Mock).mockResolvedValueOnce([123, 3000, 2, "", 0, false]);
  const result = await sdk.getProfile(existingAddress1);
  expect(result?.profile).toMatchObject({ isActive: false, tokenId: 0, nft: undefined });
  expect(getErc721Contract).not.toHaveBeenCalled();
  expect(Cookies.set).not.toHaveBeenCalled();
});

it("honors the documented positional provider and chain when creating the profile contract", () => {
  const provider = new ethers.providers.JsonRpcProvider("https://example.com", 97);
  const custom = new PancakeProfileSdk(provider, 97);
  expect(custom.provider).toBe(provider);
  expect(custom.chainId).toBe(97);
  expect(getProfileContract).toHaveBeenLastCalledWith(provider, 97);
});

it.each(["inactive", "unregistered"])("clears the active preview when the profile becomes %s", async (state) => {
  jest.clearAllMocks();
  await sdk.getProfile(existingAddress1);
  expect(Cookies.set).toHaveBeenCalledTimes(1);
  expect(Cookies.remove).not.toHaveBeenCalled();
  if (state === "inactive") {
    (sdk.profileContract.getUserProfile as jest.Mock).mockResolvedValueOnce([123, 3000, 2, "", 0, false]);
  } else {
    (sdk.profileContract.hasRegistered as jest.Mock).mockResolvedValueOnce(false);
  }
  const result = await sdk.getProfile(existingAddress1);
  expect(result?.hasRegistered).toBe(state === "inactive");
  expect(Cookies.remove).toHaveBeenCalledWith(`profile_${existingAddress1}`, {
    domain: "pancakeswap.finance",
    secure: true,
  });
  expect(Cookies.set).toHaveBeenCalledTimes(1);
});

it("keeps the unregistered response when preview removal is blocked", async () => {
  (sdk.profileContract.hasRegistered as jest.Mock).mockResolvedValueOnce(false);
  (Cookies.remove as jest.Mock).mockImplementationOnce(() => {
    throw new Error("Cookies disabled");
  });
  await expect(sdk.getProfile(existingAddress1)).resolves.toEqual({ hasRegistered: false, profile: null });
});

it.each([
  ["ipfs://example/sleepy/sunny.png", "sunny"],
  ["https://example.com/sunny.png?previous=sleepy", "sunny"],
  ["ipfs://example/sleepyhead.png", undefined],
  ["ipfs://example/001-Chef-Mixie.png", undefined],
])("matches only the image filename from the right collection for %s", async (image, expected) => {
  server.use(rest.get(`${IPFS_GATEWAY}/ipfs/:hash/sleepy.json`, (req, res, ctx) => res(ctx.json({ image }))));
  const result = await sdk.getProfile(existingAddress1);
  expect(result?.profile?.nft?.identifier).toBe(expected);
  if (!expected) expect(result?.profile?.nft).toBeNull();
});

it("treats a missing team as absent without logging a TypeError", async () => {
  const errors = jest.spyOn(console, "error");
  try {
    (sdk.profileContract.getTeamProfile as jest.Mock).mockResolvedValueOnce(null);
    await expect(sdk.getTeam(2)).resolves.toBeNull();
    expect(errors).not.toHaveBeenCalled();
  } finally {
    errors.mockRestore();
  }
});
