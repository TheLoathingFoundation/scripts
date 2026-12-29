import {
	getRankCodeForLegacyItemIndex,
	getRankCodeForStandardItemIndex,
	LEGACY_ITEMS_PER_MONTH,
} from "./itemPools";
import type { Entry, ItemPool, Result } from "./types";

interface Entrant {
	playerId: string;
	rankCode: string;
}

/**
 * List everybody who can still win something, each with their highest ranked
 * item that is still available. Players drop out once they have won, or once
 * nothing they ranked is left.
 */
export const getRemainingEntrants = (
	entries: Record<string, Entry>,
	results: Result[],
	itemPool: ItemPool,
): Entrant[] => {
	const legacyWins = results.filter(({ rankCode }) => /\d/.test(rankCode)).length;
	const standard = itemPool.standard.map(({ quantity }, index) => ({
		rankCode: getRankCodeForStandardItemIndex(index),
		quantity,
	}));
	const legacy = itemPool.legacy.map(({ quantity }, index) => ({
		rankCode: getRankCodeForLegacyItemIndex(index),
		quantity,
	}));
	const availableRankCodes = [...standard, ...(legacyWins < LEGACY_ITEMS_PER_MONTH ? legacy : [])]
		.filter(
			({ rankCode, quantity }) =>
				results.filter((result) => result.rankCode === rankCode).length < quantity,
		)
		.map(({ rankCode }) => rankCode);

	return Object.keys(entries)
		.filter((playerId) => !results.some((result) => result.playerId === playerId))
		.sort((a, b) => Number(a) - Number(b))
		.map((playerId) => ({
			playerId,
			rankCode: entries[playerId].rankings
				.map(({ key }) => key)
				.find((key) => availableRankCodes.includes(key)),
		}))
		.filter((entrant): entrant is Entrant => entrant.rankCode !== undefined);
};
