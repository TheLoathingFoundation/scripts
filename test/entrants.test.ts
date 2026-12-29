import { describe, expect, it } from "vitest";

import { getRemainingEntrants } from "../src/entrants";

const entry = (...keys: string[]) => ({
	date: "2026-12-14T12:00:00.000Z",
	message: "",
	rankings: keys.map((key) => ({ key })),
});

const win = (playerId: string, rankCode: string) => ({
	date: "2026-12-22T12:00:00.000Z",
	playerId,
	playerName: "",
	rankCode,
	item: "",
});

const itemPool = {
	standard: [
		{ name: "standard A", quantity: 1 },
		{ name: "standard B", quantity: 2 },
	],
	legacy: [
		{ name: "legacy 1", quantity: 1 },
		{ name: "legacy 2", quantity: 5 },
	],
};

describe("getRemainingEntrants", () => {
	it("lists everybody by player number with their first choice", () => {
		const entries = { "1000": entry("1", "A"), "99": entry("B") };
		expect(getRemainingEntrants(entries, [], itemPool)).toEqual([
			{ playerId: "99", rankCode: "B" },
			{ playerId: "1000", rankCode: "1" },
		]);
	});

	it("drops winners who still have choices available", () => {
		const entries = { "1": entry("A", "B"), "2": entry("B") };
		expect(getRemainingEntrants(entries, [win("1", "A")], itemPool)).toEqual([
			{ playerId: "2", rankCode: "B" },
		]);
	});

	it("moves to the next choice once an item is gone", () => {
		const entries = { "1": entry("A"), "2": entry("A", "2") };
		expect(getRemainingEntrants(entries, [win("1", "A")], itemPool)).toEqual([
			{ playerId: "2", rankCode: "2" },
		]);
	});

	it("drops players with nothing left that they ranked", () => {
		const entries = { "1": entry("A"), "2": entry("A") };
		expect(getRemainingEntrants(entries, [win("1", "A")], itemPool)).toEqual([]);
	});

	it("keeps an item available until every copy is won", () => {
		const entries = { "3": entry("B") };
		expect(getRemainingEntrants(entries, [win("1", "B")], itemPool)).toHaveLength(1);
		expect(getRemainingEntrants(entries, [win("1", "B"), win("2", "B")], itemPool)).toEqual([]);
	});

	it("stops offering legacy items once the monthly limit is reached", () => {
		const entries = { "5": entry("2", "A"), "6": entry("2") };
		const results = [win("1", "1"), win("2", "2"), win("3", "2")];
		expect(getRemainingEntrants(entries, results, itemPool)).toHaveLength(2);
		expect(getRemainingEntrants(entries, [...results, win("4", "2")], itemPool)).toEqual([
			{ playerId: "5", rankCode: "A" },
		]);
	});

	it("ignores ranked items that don't exist", () => {
		const entries = { "1": entry("C"), "2": entry("C", "A") };
		expect(getRemainingEntrants(entries, [], itemPool)).toEqual([{ playerId: "2", rankCode: "A" }]);
	});
});
