import { graphql } from "msw";
import PancakeProfileSdk from "./profile-sdk";
import { IPFS_GATEWAY, profileSubgraphApi } from "./constants/common";
import { existingAddress1, nonexistentAddress } from "./mocks/mockAddresses";
import { rest, server } from "./mocks/server";
import { getAchievementTitle, getAchievementDescription } from "./utils/transformHelpers";
import { Achievement, Campaign, GetProfileResponse, Profile } from "./types";

jest.mock("./utils/contractHelpers");

const sdk = new PancakeProfileSdk();

it("types the registration flag on the response and permits missing team and NFT data", async () => {
  const expected: Profile = {
    userId: 123,
    username: "Cheems",
    points: 3000,
    teamId: 2,
    tokenId: 555,
    nftAddress: "0xDf7952B35f24aCF7fC0487D01c8d5690a60DBa07",
    isActive: true,
    team: null,
    nft: null,
  };
  jest.spyOn(sdk, "getTeam").mockResolvedValueOnce(null);
  server.use(rest.get(`${IPFS_GATEWAY}/ipfs/:hash/sleepy.json`, (req, res, ctx) => res(ctx.status(500))));
  await expect(sdk.getProfile(existingAddress1)).resolves.toEqual({ hasRegistered: true, profile: expected });
  const unregistered: GetProfileResponse = { hasRegistered: false, profile: null };
  await expect(sdk.getProfile(nonexistentAddress)).resolves.toEqual(unregistered);
});

it("allows the unknown campaign type returned by the SDK", async () => {
  const points = [{ id: existingAddress1, campaignId: "unknown", points: "1" }];
  server.use(graphql.link(profileSubgraphApi).query("getUser", (req, res, ctx) => res(ctx.data({ user: { points } }))));
  const expected: Achievement["type"] = "Unknown";
  const [achievement] = await sdk.getAchievements(existingAddress1);
  expect(achievement.type).toBe(expected);
});

describe("campaign metadata", () => {
  it("supplies a readable title when a campaign omits its optional title", () => {
    expect(getAchievementTitle({ id: "7", type: "teambattle" })).toBe("Unidentified campaign 7");
  });

  it("uses translated title fallback text in both IFO messages", () => {
    const campaign: Campaign = { id: "8", type: "ifo", title: { id: 42, fallback: "Spring Sale" } };
    expect(getAchievementTitle(campaign)).toMatchObject({
      fallback: "IFO Shopper: Spring Sale",
      data: { name: "Spring Sale" },
    });
    expect(getAchievementDescription(campaign)).toMatchObject({
      fallback: "Committed more than $5 worth of LP in the Spring Sale IFO",
      data: { name: "Spring Sale" },
    });
  });
});
