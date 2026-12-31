import { request, gql } from "graphql-request";
import Cookies from "js-cookie";
import { ethers, Contract } from "ethers";
import simpleRpcProvider from "./utils/providers";
import { getProfileContract } from "./utils/contractHelpers";
import { profileApi, profileSubgraphApi, MAINNET_CHAIN_ID } from "./constants/common";
import { campaignMap } from "./constants/campaigns";
import teamsList from "./constants/teams";
import { Achievement, Team, GetProfileResponse, Profile, Nft, UserPointIncreaseEvent } from "./types";
import { getAchievementDescription, getAchievementTitle, transformProfileResponse } from "./utils/transformHelpers";
import { getNftByTokenId } from "./utils/collectibles";

type SdkConstructorArguments = {
  provider?: ethers.providers.JsonRpcProvider;
  chainId?: number;
};

const updatePreview = (address: string, preview?: { username: string; avatar?: string }) => {
  const key = `profile_${address}`;
  const options = { domain: "pancakeswap.finance", secure: true };
  try {
    if (preview) {
      Cookies.set(key, preview, { ...options, expires: 30 });
    } else {
      Cookies.remove(key, options);
    }
  } catch {
    // A blocked cookie must not change the profile response.
  }
};

class PancakeProfileSdk {
  provider = simpleRpcProvider;

  chainId = MAINNET_CHAIN_ID;

  profileContract: Contract;

  constructor(provider: ethers.providers.JsonRpcProvider, chainId?: number);

  constructor(args?: SdkConstructorArguments);

  constructor(args?: SdkConstructorArguments | ethers.providers.JsonRpcProvider, chainId?: number) {
    const options = ethers.providers.Provider.isProvider(args) ? { provider: args, chainId } : args;
    if (options?.provider) this.provider = options.provider;
    if (options?.chainId) this.chainId = options.chainId;
    this.profileContract = getProfileContract(this.provider, this.chainId);
  }

  /**
   * Fetches user information via REST API
   * Contains user information and leaderboard statistics about latest trading competition.
   * API repo - https://github.com/pancakeswap/pancake-profile-api
   */
  getUsername = async (address: string): Promise<string> => {
    try {
      const response = await fetch(`${profileApi}/api/users/${address}`);
      if (!response.ok) {
        return "";
      }

      const { username } = await response.json();
      return typeof username === "string" ? username : "";
    } catch (error) {
      return "";
    }
  };

  getAchievements = async (account: string): Promise<Achievement[]> => {
    try {
      const data = await request(
        profileSubgraphApi,
        gql`
          query getUser($id: String!) {
            user(id: $id) {
              points {
                id
                campaignId
                points
              }
            }
          }
        `,
        { id: account.toLowerCase() }
      );
      if (data.user === null || data.user.points.length === 0) {
        return [];
      }
      return data.user.points.reduce((accum: Achievement[], userPoint: UserPointIncreaseEvent) => {
        if (!userPoint || typeof userPoint.id !== "string" || typeof userPoint.campaignId !== "string") {
          return accum;
        }
        const { points } = userPoint;
        if (typeof points !== "number" && (typeof points !== "string" || !points.trim())) {
          return accum;
        }
        const value = Number(points);
        if (!Number.isFinite(value)) {
          return accum;
        }
        const campaignMeta = campaignMap.get(userPoint.campaignId);

        return [
          ...accum,
          {
            id: userPoint.campaignId,
            type: campaignMeta?.type ?? "Unknown",
            address: userPoint.id,
            title: getAchievementTitle(campaignMeta, userPoint.campaignId),
            description: getAchievementDescription(campaignMeta),
            badge: campaignMeta?.badge ?? "unknown",
            points: value,
          },
        ];
      }, []);
    } catch (error) {
      return [];
    }
  };

  /**
   * Fetches team information from
   * Contains team name, number of users, total number of points for the team and whether the team is joinable.
   * This data is combined with static team data (images, description, etc) that is stored in constant in this repo.
   * Contract repo - https://github.com/pancakeswap/pancake-contracts/tree/master/projects/profile-nft-gamification
   */
  getTeam = async (teamId: number): Promise<Team | null> => {
    try {
      const team = await this.profileContract.getTeamProfile(teamId);
      const staticTeamInfo = teamsList.find((staticTeam) => staticTeam.id === teamId);
      if (!team || !staticTeamInfo) {
        return null;
      }

      const { 0: teamName, 2: numberUsers, 3: numberPoints, 4: isJoinable } = team;
      return {
        ...staticTeamInfo,
        isJoinable,
        name: teamName,
        users: numberUsers.toNumber(),
        points: numberPoints.toNumber(),
      };
    } catch (error) {
      console.error("getTeam error:", error);
      return null;
    }
  };

  /**
   * Fetches profile information for specified address.
   * This function combines data from getUsername and getTeam with profile data received getUserProfile method
   * from PancakeProfile contract.
   * NFT's bunnyId is retrieved from PancakeBunnies contract and mapped to static NFT data stored in constant.
   * Contracts repo - https://github.com/pancakeswap/pancake-contracts/tree/master/projects/profile-nft-gamification
   */
  getProfile = async (address: string): Promise<GetProfileResponse | null> => {
    try {
      const hasRegistered = (await this.profileContract.hasRegistered(address)) as boolean;

      if (!hasRegistered) {
        updatePreview(address);
        return { hasRegistered, profile: null };
      }

      const profileResponse = await this.profileContract.getUserProfile(address);
      const { userId, points, teamId, tokenId, nftAddress, isActive } = transformProfileResponse(profileResponse);
      const team = await this.getTeam(teamId);
      const username = await this.getUsername(address);

      // If the profile is not active the tokenId returns 0, which is still a valid token id
      // so only fetch the nft data if active
      let nft: Nft | null | undefined;
      if (isActive) {
        nft = await getNftByTokenId(nftAddress, tokenId, this.provider, this.chainId);
        const avatar = nft ? `https://pancakeswap.finance/images/nfts/${nft.images.sm}` : undefined;
        updatePreview(address, { username, avatar });
      } else {
        updatePreview(address);
      }

      const profile: Profile = {
        userId,
        points,
        teamId,
        tokenId,
        username,
        nftAddress,
        isActive,
        nft,
        team,
      };

      return { hasRegistered, profile };
    } catch (error) {
      console.error("getProfile error: ", error);
      return null;
    }
  };
}

export default PancakeProfileSdk;
