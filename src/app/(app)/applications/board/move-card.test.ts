import { describe, expect, it } from "vitest";
import { STAGES, type Stage } from "@/lib/stages";
import { moveCard, type BoardState, type Card } from "./move-card";

const card = (id: string, stage: Stage, appliedOn: string | null = null): Card => ({
  id,
  role: id,
  company: "Acme",
  stage,
  location: null,
  appliedOn,
});

const board = (...cards: Card[]): BoardState => ({
  cards,
  counts: Object.fromEntries(STAGES.map((s) => [s, cards.filter((c) => c.stage === s).length])) as Record<Stage, number>,
});

const today = "2027-01-31";

describe("moveCard", () => {
  it("puts the card on top of its new column and keeps the counts right", () => {
    const before = board(card("a", "offer"), card("b", "preparing"), card("c", "preparing"));
    const after = moveCard(before, { id: "c", stage: "offer", today });
    expect(after.cards.map((c) => [c.id, c.stage])).toEqual([
      ["c", "offer"],
      ["a", "offer"],
      ["b", "preparing"],
    ]);
    expect(after.counts).toMatchObject({ preparing: 1, offer: 2 });
  });

  it("fills in the date applied only when moving to applied without one", () => {
    const before = board(card("a", "preparing"), card("b", "preparing", "2027-01-02"));
    const dateOf = (id: string, stage: Stage) =>
      moveCard(before, { id, stage, today }).cards.find((c) => c.id === id)?.appliedOn;
    expect(dateOf("a", "applied")).toBe(today);
    expect(dateOf("b", "applied")).toBe("2027-01-02");
    expect(dateOf("a", "rejected")).toBeNull();
  });

  it("changes nothing for the same stage or a card that is gone", () => {
    const before = board(card("a", "offer"));
    expect(moveCard(before, { id: "a", stage: "offer", today })).toBe(before);
    expect(moveCard(before, { id: "b", stage: "offer", today })).toBe(before);
  });
});
