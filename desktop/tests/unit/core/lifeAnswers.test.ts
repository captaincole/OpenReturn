import { describe, expect, it } from "vitest";
import { lifeAnswersMessage } from "../../../src/core/lifeAnswers";

const home = { id: "home", ask: "Did you own your home?" };
const car = { id: "car", ask: "Did you register a car?" };

describe("the message of a tapped answer", () => {
  it("is one word when one question is open", () => {
    expect(lifeAnswersMessage([home], new Map([["home", false]]))).toBe("No");
  });

  it("carries each answer with its question when several are open", () => {
    const both = new Map([
      ["car", false],
      ["home", true],
    ]);
    expect(lifeAnswersMessage([home, car], both)).toBe(
      "Did you own your home? Yes.\nDid you register a car? No.",
    );
    expect(lifeAnswersMessage([home, car], new Map([["car", true]]))).toBe(
      "Did you register a car? Yes.",
    );
  });
});
