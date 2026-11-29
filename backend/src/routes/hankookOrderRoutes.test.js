import assert from "node:assert/strict";
import { test } from "node:test";
import { buildOrderItems } from "./hankookOrderRoutes.js";

test("builds order lines from the server menu instead of submitted prices or names", () => {
  assert.deepEqual(
    buildOrderItems([{ dishId: "main-bibimbap", quantity: 2, name: "Forged dish", price: 0 }]),
    [{
      dishId: "main-bibimbap",
      name: "Bulgogi Bibimbap",
      unitPrice: 16,
      quantity: 2,
      lineTotal: 32,
    }]
  );
});

test("combines duplicate dishes and rejects unknown dishes or excessive quantities", () => {
  assert.equal(buildOrderItems([{ dishId: "main-bibimbap", quantity: 21 }]), null);
  assert.equal(buildOrderItems([{ dishId: "not-on-menu", quantity: 1 }]), null);
  assert.equal(
    buildOrderItems([
      { dishId: "main-bibimbap", quantity: 2 },
      { dishId: "main-bibimbap", quantity: 3 },
    ])[0].quantity,
    5
  );
});
