import { bufferToFile, fileToBuffer } from "kolmafia";

import { getRemainingEntrants } from "../entrants";
import { loadEntries } from "../entries";
import { getItemPool } from "../itemPools";
import { getResultsByDate } from "../results";
import { getDateKey, getMonthName } from "../time";
import { registerResult } from "./registerResult";

const DISCUSSIONS_REPO = "TheLoathingFoundation/operations";

const getDrawFileName = (date: Date): string => `TLF-draw-${getDateKey(date)}.md`;

const getNextSteps = (baseDate: Date): string[] => {
	const title = `${getMonthName(baseDate)}, ${baseDate.getFullYear()}`;
	return [
		`Everything has been drawn for ${title}. Next steps:`,
		"",
		`1. Check ${getDrawFileName(baseDate)} in KoLmafia's data folder.`,
		"2. Post it to the GitHub discussion by running this in that folder:",
		"",
		`gh discussion comment -R ${DISCUSSIONS_REPO} -F ${getDrawFileName(baseDate)} ` +
			`$(gh discussion list -R ${DISCUSSIONS_REPO} -c Drawings -S '${title} in:title' ` +
			`--json number,title --jq '.discussions[] | select(.title == "${title}") | .number')`,
		"",
		`3. Send the results kmail: tlf announceWinners date=${getDateKey(baseDate)} forRealsies`,
	];
};

/**
 * Draw winners until nobody is left who can still win something, or until count
 * winners were drawn. Every winner is registered as they are drawn, so running
 * it again carries on from there. Each round is also added to a Markdown file to
 * post on the month's GitHub discussion.
 *
 * The dry run lists the remaining entrants without rolling, so that a roll can't
 * be previewed and repeated.
 */
export const drawWinners = (
	baseDate = new Date(),
	count = Infinity,
	save = false,
	debug = false,
) => {
	const itemPool = getItemPool(baseDate);
	const entries = loadEntries(baseDate);
	if (Object.keys(entries).length === 0) {
		console.log(`There are no entries for ${getDateKey(baseDate)}.`);
		return;
	}

	const getEntrants = () => getRemainingEntrants(entries, getResultsByDate(baseDate), itemPool);
	let entrants = getEntrants();

	if (entrants.length > 0 && (!save || debug)) {
		console.log(`${entrants.length} remaining entrants:\n`);
		entrants.forEach(({ playerId }) => console.log(playerId));
		console.log(`\nDry run, nobody was drawn. Re-run with \`forRealsies\` to draw the winners.`);
		return;
	}

	for (let drawn = 0; drawn < count && entrants.length > 0; drawn++) {
		const winnerIndex = Math.floor(Math.random() * entrants.length);
		const { playerId, rankCode } = entrants[winnerIndex];
		const roll = `Rolling 1d${entrants.length}: ${winnerIndex + 1}`;
		console.log(roll);
		const winner = registerResult(playerId, rankCode, baseDate, save, debug);

		const round = [
			`<details><summary>${entrants.length} entrants</summary>`,
			"",
			...entrants.map((entrant, index) => `${index + 1}. ${entrant.playerId}`),
			"",
			"</details>",
			"",
			roll,
			"",
			`**${winner}**`,
			"",
			"",
		].join("\n");
		const fileName = getDrawFileName(baseDate);
		if (!bufferToFile(`${fileToBuffer(fileName)}${round}`, fileName)) {
			throw new Error(`Could not write ${fileName}`);
		}
		entrants = getEntrants();
	}

	console.log("");
	if (entrants.length > 0) {
		console.log(`${entrants.length} remaining entrants. Run it again to draw the next winner.`);
		return;
	}
	getNextSteps(baseDate).forEach((line) => console.log(line));
};
