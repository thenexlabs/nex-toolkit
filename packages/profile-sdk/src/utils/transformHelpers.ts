import { Campaign, TranslatableText, Profile } from "../types";

export type ProfileResponse = {
  0: string;
  1: string;
  2: string;
  3: string;
  4: string;
  5: boolean;
};

type ContractProfile = Pick<Profile, "userId" | "points" | "teamId" | "tokenId" | "nftAddress" | "isActive">;

export const transformProfileResponse = (profileResponse: ProfileResponse): ContractProfile => {
  const { 0: userId, 1: numberPoints, 2: teamId, 3: nftAddress, 4: tokenId, 5: isActive } = profileResponse;

  return {
    userId: Number(userId),
    points: Number(numberPoints),
    teamId: Number(teamId),
    tokenId: Number(tokenId),
    nftAddress,
    isActive,
  };
};

const campaignName = (title: TranslatableText): string => (typeof title === "string" ? title : title.fallback);

export const getAchievementTitle = (campaign?: Campaign, campaignId?: string): TranslatableText => {
  if (!campaign?.title) {
    return `Unidentified campaign ${campaignId ?? campaign?.id}`;
  }
  if (campaign.type !== "ifo") return campaign.title;

  const name = campaignName(campaign.title);
  return { id: 999, fallback: `IFO Shopper: ${name}`, data: { name } };
};

export const getAchievementDescription = (campaign?: Campaign): TranslatableText | undefined => {
  if (!campaign) return "Achievement metadata is not found";
  if (campaign.type !== "ifo" || !campaign.title) return campaign.description;

  const name = campaignName(campaign.title);
  return {
    id: 999,
    fallback: `Committed more than $5 worth of LP in the ${name} IFO`,
    data: { name },
  };
};
