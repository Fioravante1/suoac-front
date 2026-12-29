import { afterEach, describe, expect, it } from "vitest";

import { focusFirst } from "./focus-first";

function addButton(isDisabled = false): HTMLButtonElement {
  const button = document.createElement("button");
  button.disabled = isDisabled;
  document.body.append(button);

  return button;
}

describe("focusFirst", () => {
  afterEach(() => document.body.replaceChildren());

  it("pula o que sumiu da tela e o que está desativado", () => {
    const last = addButton();

    focusFirst(null, document.body, document.createElement("button"), addButton(true), last);

    expect(last).toHaveFocus();
  });

  it("para no primeiro que aceita", () => {
    const first = addButton();

    focusFirst(first, addButton());

    expect(first).toHaveFocus();
  });
});
