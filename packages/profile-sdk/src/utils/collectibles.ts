import { ethers } from "ethers";
import Nfts, { nftSources } from "../constants/nfts";
import { IPFS_GATEWAY } from "../constants/common";
import { Nft, NftType, NftUriData } from "../types";
import { getNftAddress } from "./addressHelpers";
import { getErc721Contract } from "./contractHelpers";

const getNftType = (nftAddress: string, chainId: number): NftType | undefined => {
  if (typeof nftAddress !== "string" || !nftAddress) return undefined;
  return Object.values(NftType).find((type) => {
    const address = getNftAddress(nftSources[type].address, chainId);
    return address?.toLowerCase() === nftAddress.toLowerCase();
  });
};

export const getIdentifierKeyFromAddress = (nftAddress: string, chainId: number): string | null => {
  const type = getNftType(nftAddress, chainId);
  return type ? nftSources[type].identifierKey : null;
};

/**
 * Some sources like Pancake do not return HTTP tokenURI's
 */
export const getTokenUrl = (tokenUri: string): string => {
  if (tokenUri.startsWith("ipfs://")) {
    return `${IPFS_GATEWAY}/ipfs/${tokenUri.slice(7)}`;
  }

  return tokenUri;
};

export const getTokenUriData = async (
  nftAddress: string,
  tokenId: number,
  provider: ethers.providers.JsonRpcProvider
): Promise<NftUriData | null> => {
  try {
    const contract = getErc721Contract(nftAddress, provider);
    const tokenUri = await contract.tokenURI(tokenId);
    const uriDataResponse = await fetch(getTokenUrl(tokenUri));

    if (!uriDataResponse.ok) {
      return null;
    }

    const uriData: NftUriData = await uriDataResponse.json();
    return uriData;
  } catch (error) {
    console.error("getTokenUriData", error);
    return null;
  }
};

export const getNftByTokenId = async (
  nftAddress: string,
  tokenId: number,
  provider: ethers.providers.JsonRpcProvider,
  chainId: number
): Promise<Nft | null> => {
  const type = getNftType(nftAddress, chainId);
  if (!type) return null;

  const uriData = await getTokenUriData(nftAddress, tokenId, provider);
  const image = uriData?.[nftSources[type].identifierKey];
  if (typeof image !== "string") return null;

  const filename = image.split(/[?#]/, 1)[0].split("/").pop();
  const identifier = filename?.replace(/\.[^.]+$/, "");
  return Nfts.find((nft) => nft.type === type && nft.identifier === identifier) ?? null;
};
