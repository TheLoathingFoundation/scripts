import { getPlayerName } from "kolmafia";

import { getItemByRankCode, getItemPool } from "../itemPools";
import { loadResults, saveResults } from "../results";
import { getDateKey } from "../time";

export const registerResult = (
	playerId: string,
	rankCode: string,
	date = new Date(),
	save = false,
	debug = false,
) => {
	const results = loadResults();
	const key = getDateKey(date);
	const itemPool = getItemPool(date);

	if (!(key in results)) {
		results[key] = [];
	}
	const existingIndex = results[key].findIndex((r) => r.playerId === playerId);
	if (existingIndex >= 0) {
		console.log(`Player ${playerId} already has a result for ${key}. Skipping.`);
		return;
	}

	const item = getItemByRankCode(rankCode, itemPool);
	const result = {
		playerId: playerId,
		playerName: getPlayerName(Number.parseInt(playerId)),
		item: item.name,
		date: date.toISOString(),
		rankCode: rankCode,
	};
	results[key].push(result);
	const description = `${result.playerName} (#${playerId}): ${result.item} (${rankCode})`;
	console.log(description);

	if (save && !debug) {
		saveResults(results);
	}
	return description;
};
