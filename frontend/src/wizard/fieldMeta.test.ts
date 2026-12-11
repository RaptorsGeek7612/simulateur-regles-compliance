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

  // G2
  it("describes the admission request and the announced intention", () => {
    expect(tokenFieldMeta.admissionRequestSubmitted).toEqual({
      label: "Une demande d'admission à la négociation a été présentée",
      help: "Le titre VI (abus de marché) s'applique dès la demande (art. 86§1). Pour un crypto-actif autre qu'un ART ou un EMT, un livre blanc doit être rédigé, notifié et publié avant de la présenter (art. 5§1).",
    });
    expect(tokenFieldMeta.admissionIntentionAnnounced).toEqual({
      label: "L'offreur a annoncé son intention de demander l'admission à la négociation",
      help: "Une simple annonce fait tomber les exclusions des §2 et §3 de l'art. 4 (art. 4§4), mais ne déclenche pas le titre VI.",
    });
  });

  // G3
  it("says the utility exclusion falls on announcement, request or admission (art. 4§4)", () => {
    expect(tokenFieldMeta.utilityGoodOrServiceOperational.help).toBe(
      "Condition de l'exclusion du titre II pour un jeton utilitaire (art. 4§3 c). Elle tombe si l'admission à la négociation est annoncée, demandée ou obtenue (art. 4§4)."
    );
  });
});
