import { describe, expect, it } from "vitest";
import { tokenFieldMeta } from "./fieldMeta";

describe("tokenFieldMeta", () => {
  // G1
  it("defines a free-of-charge offer exactly as MiCA art. 4§3 does", () => {
    expect(tokenFieldMeta.isFreeOfCharge.label).toBe("Offert gratuitement");
    expect(tokenFieldMeta.isFreeOfCharge.help).toBe(
      "Au sens de l'art. 4§3 a). L'offre n'est pas gratuite si l'acheteur doit fournir, ou s'engager à fournir, des données personnelles à l'offreur en échange du crypto-actif, ou si l'offreur reçoit des détenteurs potentiels des frais, des commissions ou des avantages pécuniaires ou non pécuniaires en échange du crypto-actif."
    );
  });
});
