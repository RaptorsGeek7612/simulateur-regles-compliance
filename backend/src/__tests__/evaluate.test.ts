import { describe, expect, it } from "vitest";
import { deriveClassification, evaluateQuestionnaire } from "../engine/evaluate.js";
import { EMPTY_QUESTIONNAIRE, type QuestionnaireAnswers } from "../engine/questionnaire.js";

function withAnswers(overrides: {
  role?: Partial<QuestionnaireAnswers["role"]>;
  token?: Partial<QuestionnaireAnswers["token"]>;
  casp?: Partial<QuestionnaireAnswers["casp"]>;
  marketAbuse?: Partial<QuestionnaireAnswers["marketAbuse"]>;
}): QuestionnaireAnswers {
  const base = JSON.parse(JSON.stringify(EMPTY_QUESTIONNAIRE)) as QuestionnaireAnswers;
  return {
    role: { ...base.role, ...overrides.role },
    token: { ...base.token, ...overrides.token },
    casp: { ...base.casp, ...overrides.casp },
    marketAbuse: { ...base.marketAbuse, ...overrides.marketAbuse },
  };
}

function ruleIds(answers: QuestionnaireAnswers): string[] {
  return evaluateQuestionnaire(answers).map((r) => r.ruleId);
}

describe("deriveClassification", () => {
  it("excludes financial instruments even if they also reference a fiat currency", () => {
    const d = deriveClassification(
      withAnswers({ token: { isFinancialInstrument: true, referencesSingleFiatCurrency: true } })
    );
    expect(d).toEqual({ isEMT: false, isART: false, isUtilityExempt: false, isOtherCryptoAsset: false });
  });

  it("excludes unique NFTs", () => {
    const d = deriveClassification(withAnswers({ token: { isNFTUnique: true } }));
    expect(d).toEqual({ isEMT: false, isART: false, isUtilityExempt: false, isOtherCryptoAsset: false });
  });

  it("classifies as EMT when referencing a single fiat currency", () => {
    const d = deriveClassification(withAnswers({ token: { referencesSingleFiatCurrency: true } }));
    expect(d).toEqual({ isEMT: true, isART: false, isUtilityExempt: false, isOtherCryptoAsset: false });
  });

  it("classifies as ART when referencing multiple assets, and EMT takes priority over ART", () => {
    const art = deriveClassification(withAnswers({ token: { referencesMultipleAssetsOrBasket: true } }));
    expect(art).toEqual({ isEMT: false, isART: true, isUtilityExempt: false, isOtherCryptoAsset: false });

    const both = deriveClassification(
      withAnswers({ token: { referencesSingleFiatCurrency: true, referencesMultipleAssetsOrBasket: true } })
    );
    expect(both.isEMT).toBe(true);
    expect(both.isART).toBe(false);
  });

  it("classifies as utility-exempt only when the good or service already exists (art. 4§3 c)", () => {
    const exempt = deriveClassification(
      withAnswers({ token: { isUtilityToken: true, utilityGoodOrServiceOperational: true } })
    );
    expect(exempt.isUtilityExempt).toBe(true);
    expect(exempt.isOtherCryptoAsset).toBe(false);

    const notExempt = deriveClassification(withAnswers({ token: { isUtilityToken: true } }));
    expect(notExempt.isUtilityExempt).toBe(false);
    expect(notExempt.isOtherCryptoAsset).toBe(true);

    // l'ancien champ ne suffit plus à lui seul
    const legacyOnly = deriveClassification(
      withAnswers({ token: { isUtilityToken: true, utilityUsableOnlyOnIssuerPlatform: true } })
    );
    expect(legacyOnly.isUtilityExempt).toBe(false);
    expect(legacyOnly.isOtherCryptoAsset).toBe(true);
  });

  // U1
  it("U1: an operational utility token gets the utility rule and not the general Titre II rule", () => {
    const ids = ruleIds(withAnswers({ token: { isUtilityToken: true, utilityGoodOrServiceOperational: true } }));
    expect(ids).toContain("classification-utility-exempt");
    expect(ids).not.toContain("classification-other-crypto-asset");
  });

  // U2
  it("U2: the exemption no longer depends on the legacy issuer-platform field", () => {
    for (const legacy of [true, false]) {
      const d = deriveClassification(
        withAnswers({
          token: {
            isUtilityToken: true,
            utilityGoodOrServiceOperational: true,
            utilityUsableOnlyOnIssuerPlatform: legacy,
          },
        })
      );
      expect(d).toEqual({ isEMT: false, isART: false, isUtilityExempt: true, isOtherCryptoAsset: false });
    }
  });

  // U3
  it("U3: admission to trading removes the utility exemption (art. 4§4)", () => {
    const d = deriveClassification(
      withAnswers({
        token: {
          isUtilityToken: true,
          utilityGoodOrServiceOperational: true,
          utilityUsableOnlyOnIssuerPlatform: true,
          isAdmittedToTradingPlatform: true,
        },
      })
    );
    expect(d.isUtilityExempt).toBe(false);
    expect(d.isOtherCryptoAsset).toBe(true);
  });

  // U3b (garde-fou : passe avant et après)
  it("U3b: the operational box alone does not exempt a non-utility token", () => {
    const d = deriveClassification(
      withAnswers({ token: { isUtilityToken: false, utilityGoodOrServiceOperational: true } })
    );
    expect(d.isUtilityExempt).toBe(false);
    expect(d.isOtherCryptoAsset).toBe(true);
  });

  // N1
  it("N1: a submitted admission request removes the utility exemption (art. 4§4)", () => {
    const d = deriveClassification(
      withAnswers({
        token: { isUtilityToken: true, utilityGoodOrServiceOperational: true, admissionRequestSubmitted: true },
      })
    );
    expect(d.isUtilityExempt).toBe(false);
    expect(d.isOtherCryptoAsset).toBe(true);
  });

  // N2
  it("N2: an announced admission intention removes the utility exemption (art. 4§4)", () => {
    const d = deriveClassification(
      withAnswers({
        token: { isUtilityToken: true, utilityGoodOrServiceOperational: true, admissionIntentionAnnounced: true },
      })
    );
    expect(d.isUtilityExempt).toBe(false);
    expect(d.isOtherCryptoAsset).toBe(true);
  });

  it("falls back to 'other crypto asset' when nothing else matches", () => {
    const d = deriveClassification(withAnswers({}));
    expect(d).toEqual({ isEMT: false, isART: false, isUtilityExempt: false, isOtherCryptoAsset: true });
  });
});

describe("evaluateQuestionnaire — classification", () => {
  it("returns only the exclusion rule for a MiFID II financial instrument", () => {
    const ids = ruleIds(withAnswers({ token: { isFinancialInstrument: true } }));
    expect(ids).toContain("classification-excluded-financial-instrument");
    expect(ids).not.toContain("classification-other-crypto-asset");
  });

  it("returns the EMT rule for a single-fiat-referencing token", () => {
    const ids = ruleIds(withAnswers({ token: { referencesSingleFiatCurrency: true } }));
    expect(ids).toContain("classification-emt");
  });

  // U4
  it("U4: the utility-exempt rule carries the exact art. 4§3 c) / 4§4 texts", () => {
    const rule = evaluateQuestionnaire(
      withAnswers({ token: { isUtilityToken: true, utilityGoodOrServiceOperational: true } })
    ).find((r) => r.ruleId === "classification-utility-exempt");
    expect(rule).toBeDefined();
    expect(rule!.articleRef).toBe("Art. 4§3 c) (approximatif)");
    expect(rule!.title).toBe("Jeton utilitaire : titre II non applicable");
    expect(rule!.label).toBe(
      "Jeton utilitaire donnant accès à un bien ou service qui existe déjà : titre II non applicable"
    );
    expect(rule!.obligations).toEqual([
      "Aucune obligation du titre II pour cette offre (livre blanc, communications commerciales, obligations de l'art. 14)",
      "L'exclusion tombe si l'offreur annonce son intention de demander l'admission à la négociation (art. 4§4)",
    ]);
    expect(rule!.explanation).toBe(
      "Le jeton utilitaire donne accès à un bien ou à un service qui existe déjà ou qui est déjà opérationnel : l'art. 4§3 c) écarte tout le titre II pour cette offre, pas seulement le livre blanc. Cette exclusion tombe si l'offreur, ou une personne agissant pour son compte, fait connaître son intention de demander l'admission à la négociation (art. 4§4). Si le bien ou le service n'existe pas encore, le jeton n'est pas exclu."
    );
  });

  // V4
  it("warns that a not-yet-operational utility token stays under Title II (art. 4§6)", () => {
    const rule = evaluateQuestionnaire(
      withAnswers({ token: { isUtilityToken: true, isOfferedToPublic: true } })
    ).find((r) => r.ruleId === "classification-utility-not-yet-operational");
    expect(rule).toBeDefined();
    expect(rule!.articleRef).toBe("Art. 4§6 (approximatif)");
    expect(rule!.title).toBe("Jeton utilitaire : service pas encore opérationnel");
    expect(rule!.verdict).toBe("warning");
    expect(rule!.label).toBe(
      "Jeton utilitaire donnant accès à un bien ou service qui n'existe pas encore : titre II applicable"
    );
    expect(rule!.obligations).toEqual([
      "Pas d'exclusion au titre de l'art. 4§3 c) : les règles du titre II s'appliquent",
      "En cas d'offre au public : durée de l'offre décrite dans le livre blanc limitée à 12 mois à compter de sa publication (art. 4§6)",
    ]);
    expect(rule!.explanation).toBe(
      "Le jeton utilitaire donne accès à un bien ou à un service qui n'existe pas encore ou qui n'est pas encore opérationnel : il n'est pas exclu par l'art. 4§3 c) et relève du titre II. En cas d'offre au public, l'art. 4§6 limite la durée de l'offre décrite dans le livre blanc à 12 mois à compter de sa publication."
    );
  });

  // V4b (garde-fou)
  it("does not warn about art. 4§6 once the service is operational", () => {
    const ids = ruleIds(withAnswers({ token: { isUtilityToken: true, utilityGoodOrServiceOperational: true } }));
    expect(ids).not.toContain("classification-utility-not-yet-operational");
  });

  // V4c (garde-fou)
  it("does not warn about art. 4§6 for a free offer not admitted to trading", () => {
    const ids = ruleIds(withAnswers({ token: { isUtilityToken: true, isFreeOfCharge: true } }));
    expect(ids).not.toContain("classification-utility-not-yet-operational");
  });

  // V4d
  it("warns about art. 4§6 again for a free offer admitted to trading (art. 4§4)", () => {
    const ids = ruleIds(
      withAnswers({
        token: { isUtilityToken: true, isFreeOfCharge: true, isAdmittedToTradingPlatform: true },
      })
    );
    expect(ids).toContain("classification-utility-not-yet-operational");
  });

  // Y1
  it("does not warn about art. 4§6 without a public offer or admission to trading", () => {
    const ids = ruleIds(withAnswers({ token: { isUtilityToken: true } }));
    expect(ids).not.toContain("classification-utility-not-yet-operational");
  });

  // Y2 (garde-fou)
  it("does not warn about art. 4§6 for a free public offer not admitted to trading", () => {
    const ids = ruleIds(
      withAnswers({ token: { isUtilityToken: true, isOfferedToPublic: true, isFreeOfCharge: true } })
    );
    expect(ids).not.toContain("classification-utility-not-yet-operational");
  });

  // Y3 (garde-fou)
  it("warns about art. 4§6 for a paid utility token admitted to trading without a public offer", () => {
    const ids = ruleIds(withAnswers({ token: { isUtilityToken: true, isAdmittedToTradingPlatform: true } }));
    expect(ids).toContain("classification-utility-not-yet-operational");
  });

  // N9
  it("N9: warns about art. 4§6 once admission is requested or announced, without a public offer", () => {
    for (const field of ["admissionRequestSubmitted", "admissionIntentionAnnounced"] as const) {
      const ids = ruleIds(withAnswers({ token: { isUtilityToken: true, [field]: true } }));
      expect(ids, field).toContain("classification-utility-not-yet-operational");
    }
  });

  // U5
  it("U5: the other-crypto-asset explanation mentions the art. 4§3 c) utility exclusion", () => {
    const rule = evaluateQuestionnaire(withAnswers({})).find(
      (r) => r.ruleId === "classification-other-crypto-asset"
    );
    expect(rule).toBeDefined();
    expect(rule!.explanation).toBe(
      "Le jeton ne se référence pas à une monnaie fiat unique, ni à un panier d'actifs, et n'est pas un jeton utilitaire exclu par l'art. 4§3 c) : il relève du régime général du Titre II (offre au public / admission à la négociation de crypto-actifs autres que ART et EMT)."
    );
  });
});

describe("evaluateQuestionnaire — issuer obligations", () => {
  it("requires a white paper above the 1M€ small-offer threshold", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { isOfferedToPublic: true, isFreeOfCharge: false, offerValueEUR12m: 1_500_000 },
    });
    const ids = ruleIds(answers);
    expect(ids).toContain("issuer-white-paper-other-crypto-asset");
    expect(ids).not.toContain("issuer-small-offer-exemption");
  });

  it("exempts a white paper below the 1M€ threshold", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { isOfferedToPublic: true, offerValueEUR12m: 500_000 },
    });
    const ids = ruleIds(answers);
    expect(ids).toContain("issuer-small-offer-exemption");
    expect(ids).not.toContain("issuer-white-paper-other-crypto-asset");
  });

  it("exempts a free-of-charge offer regardless of value", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { isOfferedToPublic: true, isFreeOfCharge: true, offerValueEUR12m: 10_000_000 },
    });
    expect(ruleIds(answers)).toContain("issuer-free-of-charge-exemption");
  });

  // U6
  it("U6: the free-of-charge exemption does not apply once the token is admitted to trading", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { isOfferedToPublic: true, isFreeOfCharge: true, isAdmittedToTradingPlatform: true },
    });
    expect(ruleIds(answers)).not.toContain("issuer-free-of-charge-exemption");
  });

  // V1
  it("describes the free-of-charge exclusion as covering the whole Title II", () => {
    const rule = evaluateQuestionnaire(
      withAnswers({
        role: { isIssuer: true },
        token: { isOfferedToPublic: true, isFreeOfCharge: true },
      })
    ).find((r) => r.ruleId === "issuer-free-of-charge-exemption");
    expect(rule).toBeDefined();
    expect(rule!.title).toBe("Offre gratuite : titre II non applicable");
    expect(rule!.label).toBe("Crypto-actif offert gratuitement : titre II non applicable");
    expect(rule!.obligations).toEqual([
      "Aucune obligation du titre II pour cette offre (livre blanc, communications commerciales, obligations de l'art. 14)",
      "L'exclusion tombe si l'offreur annonce son intention de demander l'admission à la négociation (art. 4§4)",
    ]);
    expect(rule!.explanation).toBe(
      "Une offre réellement gratuite est exclue de tout le titre II par l'art. 4§3 a), pas seulement du livre blanc. Elle n'est pas gratuite si l'acheteur doit fournir, ou s'engager à fournir, des données personnelles à l'offreur, ou si l'offreur reçoit des détenteurs potentiels des frais, des commissions ou des avantages pécuniaires ou non pécuniaires, en échange du crypto-actif. Cette exclusion tombe si l'offreur, ou une personne agissant pour son compte, fait connaître son intention de demander l'admission à la négociation (art. 4§4)."
    );
  });

  // V2
  it("loses the small-offer exemption once admitted to trading (art. 4§4)", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { isOfferedToPublic: true, offerValueEUR12m: 500_000, isAdmittedToTradingPlatform: true },
    });
    expect(ruleIds(answers)).not.toContain("issuer-small-offer-exemption");
  });

  // V3
  it("requires a white paper for admission to trading, even for a free offer (art. 5)", () => {
    const rule = evaluateQuestionnaire(
      withAnswers({
        role: { isIssuer: true },
        token: { isOfferedToPublic: true, isFreeOfCharge: true, isAdmittedToTradingPlatform: true },
      })
    ).find((r) => r.ruleId === "issuer-white-paper-admission-to-trading");
    expect(rule).toBeDefined();
    expect(rule!.articleRef).toBe("Art. 5 (approximatif)");
    expect(rule!.title).toBe("Livre blanc requis pour l'admission à la négociation");
    expect(rule!.verdict).toBe("applicable");
    expect(rule!.label).toBe(
      "Admission à la négociation annoncée, demandée ou obtenue : livre blanc requis, quelle que soit la valeur de l'offre"
    );
    expect(rule!.obligations).toEqual([
      "Être une personne morale",
      "Rédiger, notifier et publier un livre blanc sur le crypto-actif",
      "Rédiger et publier les éventuelles communications commerciales",
      "Respecter les obligations de l'art. 14",
    ]);
    expect(rule!.explanation).toBe(
      "Pour demander l'admission à la négociation d'un crypto-actif autre qu'un ART ou un EMT, l'art. 5§1 exige notamment un livre blanc, même pour une offre gratuite ou inférieure à 1 000 000 € : les exclusions des §2 et §3 de l'art. 4 ne jouent plus dans ce cas (art. 4§4). Le livre blanc doit être rédigé, notifié et publié avant de présenter la demande d'admission (art. 5§1 b à d). Exceptions possibles : accord écrit confiant ces obligations à l'exploitant de la plate-forme (art. 5§3), ou crypto-actif déjà admis ailleurs dans l'Union avec un livre blanc à jour (art. 5§4)."
    );
  });

  // V3b (garde-fou)
  it("does not require the admission white paper when not admitted", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { isOfferedToPublic: true, isFreeOfCharge: true },
    });
    expect(ruleIds(answers)).not.toContain("issuer-white-paper-admission-to-trading");
  });

  // V3c (garde-fou)
  it("does not apply the admission white paper rule to an EMT", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { referencesSingleFiatCurrency: true, isAdmittedToTradingPlatform: true },
    });
    expect(ruleIds(answers)).not.toContain("issuer-white-paper-admission-to-trading");
  });

  it("requires ART authorization above the 5M€ average outstanding value threshold, and flags a possible exemption below it", () => {
    const above = withAnswers({
      role: { isIssuer: true },
      token: { referencesMultipleAssetsOrBasket: true, averageOutstandingValueEUR: 6_000_000, offerValueEUR12m: 0 },
    });
    expect(ruleIds(above)).toContain("issuer-authorization-art");

    const below = withAnswers({
      role: { isIssuer: true },
      token: { referencesMultipleAssetsOrBasket: true, averageOutstandingValueEUR: 1_000_000, offerValueEUR12m: 0 },
    });
    const belowIds = ruleIds(below);
    expect(belowIds).toContain("issuer-authorization-art-exempt");
    expect(belowIds).not.toContain("issuer-authorization-art");
  });

  it("ignores the offer value for the ART authorization exemption (art. 16§2 a)", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: {
        referencesMultipleAssetsOrBasket: true,
        averageOutstandingValueEUR: 1_000_000,
        offerValueEUR12m: 10_000_000,
      },
    });
    const ids = ruleIds(answers);
    expect(ids).toContain("issuer-authorization-art-exempt");
    expect(ids).not.toContain("issuer-authorization-art");
  });

  it("cites art. 16§2 a) in the ART authorization explanation", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { referencesMultipleAssetsOrBasket: true, averageOutstandingValueEUR: 6_000_000 },
    });
    const rule = evaluateQuestionnaire(answers).find((r) => r.ruleId === "issuer-authorization-art");
    expect(rule).toBeDefined();
    expect(rule?.explanation).toContain("valeur moyenne en circulation");
  });

  it("flags a missing EMT-eligible entity status, and clears it for a credit institution", () => {
    const missing = withAnswers({ role: { isIssuer: true }, token: { referencesSingleFiatCurrency: true } });
    expect(ruleIds(missing)).toContain("issuer-authorization-emt-entity-missing");

    const ok = withAnswers({
      role: { isIssuer: true },
      token: { referencesSingleFiatCurrency: true, issuerIsCreditInstitution: true },
    });
    const okIds = ruleIds(ok);
    expect(okIds).toContain("issuer-authorization-emt-entity-ok");
    expect(okIds).not.toContain("issuer-authorization-emt-entity-missing");
  });

  it("requires a reserve of assets for both EMT and ART issuers", () => {
    const emt = withAnswers({ role: { isIssuer: true }, token: { referencesSingleFiatCurrency: true } });
    expect(ruleIds(emt)).toContain("issuer-reserve-of-assets");

    const art = withAnswers({ role: { isIssuer: true }, token: { referencesMultipleAssetsOrBasket: true } });
    expect(ruleIds(art)).toContain("issuer-reserve-of-assets");
  });

  it("does not flag a 'significant token' below the art. 43§1 thresholds", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { referencesSingleFiatCurrency: true, numberOfHolders: 3_000_000 },
    });
    expect(ruleIds(answers)).not.toContain("issuer-significant-token");
  });

  it("flags a 'significant token' when one art. 43§1 quantitative criterion is exceeded", () => {
    const cases = [
      { numberOfHolders: 10_000_001 },
      { averageOutstandingValueEUR: 5_000_000_001 },
      { numberOfTransactionsPerDay: 2_500_001 },
    ];
    for (const token of cases) {
      const answers = withAnswers({
        role: { isIssuer: true },
        token: { referencesSingleFiatCurrency: true, ...token },
      });
      expect(ruleIds(answers)).toContain("issuer-significant-token");
    }
  });

  it("does not flag a 'significant token' exactly at the thresholds (strictly greater than)", () => {
    const cases = [
      { numberOfHolders: 10_000_000 },
      { averageOutstandingValueEUR: 5_000_000_000 },
      { numberOfTransactionsPerDay: 2_500_000 },
    ];
    for (const token of cases) {
      const answers = withAnswers({
        role: { isIssuer: true },
        token: { referencesSingleFiatCurrency: true, ...token },
      });
      expect(ruleIds(answers)).not.toContain("issuer-significant-token");
    }
  });

  it("explains the 3-of-7 rule for significant tokens", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { referencesSingleFiatCurrency: true, numberOfHolders: 10_000_001 },
    });
    const rule = evaluateQuestionnaire(answers).find((r) => r.ruleId === "issuer-significant-token");
    expect(rule).toBeDefined();
    expect(rule?.articleRef).toBe("Art. 43, 56 (approximatif)");
    expect(rule?.label).toBe("Un critère chiffré de jeton « significatif » est dépassé");
    expect(rule?.explanation).toBe(
      "Au moins un critère chiffré de l'art. 43§1 est dépassé (plus de 10 millions de détenteurs, plus de 5 milliards d'euros de valeur, ou plus de 2,5 millions de transactions par jour). L'ABE ne classe toutefois un jeton comme « significatif » que si au moins 3 des 7 critères de l'art. 43§1 sont remplis (art. 43§2 ; art. 56§1 pour les jetons de monnaie électronique). Le questionnaire ne mesure que le nombre de détenteurs, la valeur et le nombre de transactions par jour : la valeur des transactions (500 millions d'euros par jour) et les critères d à g ne sont pas posés."
    );
  });

  it("does not apply any issuer obligation to a non-issuer", () => {
    const ids = ruleIds(withAnswers({ role: { isIssuer: false } }));
    expect(ids.filter((id) => id.startsWith("issuer-"))).toEqual([]);
  });

  function issuerRuleIds(answers: QuestionnaireAnswers): string[] {
    return ruleIds(answers)
      .filter((id) => id.startsWith("issuer-"))
      .sort();
  }

  // S1
  it("S1: applies art. 14 duties to an admission applicant once admitted or once the request is submitted", () => {
    const admitted = withAnswers({
      role: { isOfferorOrAdmissionApplicant: true },
      token: { isAdmittedToTradingPlatform: true },
    });
    expect(ruleIds(admitted)).toContain("issuer-general-duties");

    const requested = withAnswers({
      role: { isOfferorOrAdmissionApplicant: true },
      token: { admissionRequestSubmitted: true },
    });
    expect(ruleIds(requested)).toContain("issuer-general-duties");
  });

  // S2
  it("S2: applies art. 5 white paper duties to an admission applicant once admitted or once the request is submitted", () => {
    const admitted = withAnswers({
      role: { isOfferorOrAdmissionApplicant: true },
      token: { isAdmittedToTradingPlatform: true },
    });
    expect(ruleIds(admitted)).toContain("issuer-white-paper-admission-to-trading");

    const requested = withAnswers({
      role: { isOfferorOrAdmissionApplicant: true },
      token: { admissionRequestSubmitted: true },
    });
    expect(ruleIds(requested)).toContain("issuer-white-paper-admission-to-trading");
  });

  // S3
  it("S3: gives an admission applicant exactly the art. 5 and art. 14 rules among the issuer rules", () => {
    const answers = withAnswers({
      role: { isOfferorOrAdmissionApplicant: true },
      token: { admissionRequestSubmitted: true },
    });
    expect(issuerRuleIds(answers)).toEqual(["issuer-general-duties", "issuer-white-paper-admission-to-trading"]);
  });

  // S4 (garde-fou)
  it("S4: gives an admission applicant no issuer rule for an announced intention alone", () => {
    const answers = withAnswers({
      role: { isOfferorOrAdmissionApplicant: true },
      token: { admissionIntentionAnnounced: true },
    });
    expect(issuerRuleIds(answers)).toEqual([]);
  });

  // S5 (garde-fou)
  it("S5: gives an admission applicant no issuer rule for a paid public offer without admission or request", () => {
    const answers = withAnswers({
      role: { isOfferorOrAdmissionApplicant: true },
      token: { isOfferedToPublic: true, isFreeOfCharge: false, offerValueEUR12m: 1_500_000 },
    });
    expect(issuerRuleIds(answers)).toEqual([]);
  });

  // S6 (garde-fou)
  it("S6: gives an admission applicant no issuer rule for an admitted EMT", () => {
    const answers = withAnswers({
      role: { isOfferorOrAdmissionApplicant: true },
      token: { referencesSingleFiatCurrency: true, isAdmittedToTradingPlatform: true },
    });
    expect(issuerRuleIds(answers)).toEqual([]);
  });

  // W1
  it("applies the exact art. 14 duties to a paid public offer of another crypto-asset", () => {
    const rule = evaluateQuestionnaire(
      withAnswers({ role: { isIssuer: true }, token: { isOfferedToPublic: true, offerValueEUR12m: 1_500_000 } })
    ).find((r) => r.ruleId === "issuer-general-duties");
    expect(rule).toBeDefined();
    expect(rule!.articleRef).toBe("Art. 14 (approximatif)");
    expect(rule!.title).toBe("Obligations générales de l'offreur (autre crypto-actif)");
    expect(rule!.verdict).toBe("applicable");
    expect(rule!.label).toBe(
      "Obligations de conduite de l'art. 14 (offre au public ou admission à la négociation)"
    );
    expect(rule!.obligations).toEqual([
      "Agir de manière honnête, loyale et professionnelle (art. 14§1 a)",
      "Communiquer avec les détenteurs actuels et potentiels de manière loyale, claire et non trompeuse (art. 14§1 b)",
      "Détecter, prévenir, gérer et communiquer les conflits d'intérêts (art. 14§1 c)",
      "Maintenir des systèmes et protocoles d'accès de sécurité conformes aux normes appropriées de l'Union (art. 14§1 d)",
      "Agir au mieux des intérêts des détenteurs et les traiter sur un pied d'égalité ; traitement préférentiel seulement s'il est annoncé dans le livre blanc et, le cas échéant, dans les communications commerciales (art. 14§2)",
      "En cas d'annulation d'une offre au public, restituer les fonds collectés dans un délai de 25 jours calendaires (art. 14§3)",
    ]);
    expect(rule!.explanation).toBe(
      "L'art. 14 impose ces obligations aux offreurs et aux personnes qui demandent l'admission à la négociation d'un crypto-actif autre qu'un ART ou un EMT. Elles valent aussi pour une petite offre dispensée de livre blanc (art. 4§2). Elles ne s'appliquent pas à une offre exclue du titre II (offre gratuite, art. 4§3 a ; jeton utilitaire donnant accès à un bien ou service qui existe déjà, art. 4§3 c), sauf si l'admission à la négociation est annoncée, demandée ou obtenue (art. 4§4)."
    );
  });

  // W1b (garde-fou)
  it("keeps art. 14 duties for a small offer exempt from the white paper", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { isOfferedToPublic: true, offerValueEUR12m: 500_000 },
    });
    expect(ruleIds(answers)).toContain("issuer-general-duties");
  });

  // W1c (garde-fou)
  it("keeps art. 14 duties for a token admitted to trading without public offer", () => {
    const answers = withAnswers({ role: { isIssuer: true }, token: { isAdmittedToTradingPlatform: true } });
    expect(ruleIds(answers)).toContain("issuer-general-duties");
  });

  // W2
  it("does not apply art. 14 to a free offer (art. 4§3 a)", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { isOfferedToPublic: true, isFreeOfCharge: true },
    });
    expect(ruleIds(answers)).not.toContain("issuer-general-duties");
  });

  // W2b (garde-fou)
  it("applies art. 14 again to a free offer admitted to trading (art. 4§4)", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { isOfferedToPublic: true, isFreeOfCharge: true, isAdmittedToTradingPlatform: true },
    });
    expect(ruleIds(answers)).toContain("issuer-general-duties");
  });

  // W3
  it("does not apply art. 14 to an operational utility token (art. 4§3 c)", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { isOfferedToPublic: true, isUtilityToken: true, utilityGoodOrServiceOperational: true },
    });
    expect(ruleIds(answers)).not.toContain("issuer-general-duties");
  });

  // W4
  it("does not apply art. 14 without public offer nor admission to trading", () => {
    const answers = withAnswers({ role: { isIssuer: true }, token: {} });
    expect(ruleIds(answers)).not.toContain("issuer-general-duties");
  });

  // W5
  it("applies art. 27 instead of art. 14 to an ART issuer", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { referencesMultipleAssetsOrBasket: true, isOfferedToPublic: true },
    });
    const rule = evaluateQuestionnaire(answers).find((r) => r.ruleId === "issuer-general-duties-art");
    expect(rule).toBeDefined();
    expect(rule!.articleRef).toBe("Art. 27 (approximatif)");
    expect(rule!.title).toBe("Obligations générales de l'émetteur d'ART");
    expect(rule!.verdict).toBe("applicable");
    expect(rule!.label).toBe(
      "Obligations de conduite de l'émetteur d'un jeton se référant à un ou des actifs"
    );
    expect(rule!.obligations).toEqual([
      "Agir de manière honnête, loyale et professionnelle (art. 27§1)",
      "Communiquer avec les détenteurs actuels et potentiels de manière loyale, claire et non trompeuse (art. 27§1)",
      "Agir au mieux des intérêts des détenteurs et les traiter sur un pied d'égalité ; traitement préférentiel seulement s'il est annoncé dans le livre blanc et, le cas échéant, dans les communications commerciales (art. 27§2)",
    ]);
    expect(rule!.explanation).toBe(
      "Pour un jeton se référant à un ou des actifs (ART), les obligations de conduite viennent de l'art. 27 et non de l'art. 14, qui ne vise que les autres crypto-actifs. D'autres articles du titre III complètent ces obligations ; le simulateur ne les reprend pas tous."
    );
    expect(ruleIds(answers)).not.toContain("issuer-general-duties");
  });

  // W6
  it("refers an EMT issuer to the e-money rules (art. 48)", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { referencesSingleFiatCurrency: true, isOfferedToPublic: true },
    });
    const rule = evaluateQuestionnaire(answers).find((r) => r.ruleId === "issuer-general-duties-emt");
    expect(rule).toBeDefined();
    expect(rule!.articleRef).toBe("Art. 48§4 (approximatif)");
    expect(rule!.title).toBe("Obligations générales de l'émetteur d'EMT");
    expect(rule!.verdict).toBe("applicable");
    expect(rule!.label).toBe(
      "Émetteur d'un jeton de monnaie électronique : règles de la monnaie électronique applicables"
    );
    expect(rule!.obligations).toEqual([
      "Appliquer les titres II et III de la directive 2009/110/CE (monnaie électronique), sauf disposition contraire du titre IV de MiCA",
    ]);
    expect(rule!.explanation).toBe(
      "Les jetons de monnaie électronique sont réputés être de la monnaie électronique (art. 48). L'art. 14 ne vise que les autres crypto-actifs et l'art. 27 les ART : pour un EMT, les obligations passent par la directive 2009/110/CE et par les art. 48 à 58 du titre IV, que le simulateur ne reprend qu'en partie."
    );
    const ids = ruleIds(answers);
    expect(ids).not.toContain("issuer-general-duties");
    expect(ids).not.toContain("issuer-general-duties-art");
  });

  // W7
  it("applies no general duty to an issuer of a token outside MiCA", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { isFinancialInstrument: true, isOfferedToPublic: true },
    });
    expect(ruleIds(answers).filter((id) => id.startsWith("issuer-general-duties"))).toEqual([]);
  });

  // X1
  it("X1: does not show the small-offer exemption for a free-of-charge offer", () => {
    const ids = ruleIds(
      withAnswers({
        role: { isIssuer: true },
        token: { isOfferedToPublic: true, isFreeOfCharge: true, offerValueEUR12m: 500_000 },
      })
    );
    expect(ids).not.toContain("issuer-small-offer-exemption");
    expect(ids).toContain("issuer-free-of-charge-exemption");
  });

  // X2
  it("X2: cites art. 14 in the small-offer exemption's second line", () => {
    const rule = evaluateQuestionnaire(
      withAnswers({
        role: { isIssuer: true },
        token: { isOfferedToPublic: true, offerValueEUR12m: 500_000 },
      })
    ).find((r) => r.ruleId === "issuer-small-offer-exemption");
    expect(rule).toBeDefined();
    expect(rule!.obligations).toEqual([
      "Pas de livre blanc ni de notification obligatoires en dessous de 1 000 000 € sur 12 mois",
      "Les obligations de l'art. 14 restent applicables",
    ]);
  });

  // W8
  it("W8: a utility token admitted to trading stays a general-regime crypto-asset", () => {
    const ids = ruleIds(
      withAnswers({
        role: { isIssuer: true },
        token: {
          isOfferedToPublic: true,
          isUtilityToken: true,
          utilityGoodOrServiceOperational: true,
          isAdmittedToTradingPlatform: true,
        },
      })
    );
    expect(ids).toContain("issuer-general-duties");
    expect(ids).toContain("issuer-white-paper-admission-to-trading");
    expect(ids).toContain("classification-other-crypto-asset");
    expect(ids).not.toContain("classification-utility-exempt");
  });

  // N3
  it("N3: no free-of-charge exemption once admission is requested or announced", () => {
    for (const field of ["admissionRequestSubmitted", "admissionIntentionAnnounced"] as const) {
      const ids = ruleIds(
        withAnswers({ role: { isIssuer: true }, token: { isOfferedToPublic: true, isFreeOfCharge: true, [field]: true } })
      );
      expect(ids, field).not.toContain("issuer-free-of-charge-exemption");
    }
  });

  // N4
  it("N4: no small-offer exemption once admission is requested or announced", () => {
    for (const field of ["admissionRequestSubmitted", "admissionIntentionAnnounced"] as const) {
      const ids = ruleIds(
        withAnswers({
          role: { isIssuer: true },
          token: { isOfferedToPublic: true, offerValueEUR12m: 500_000, [field]: true },
        })
      );
      expect(ids, field).not.toContain("issuer-small-offer-exemption");
    }
  });

  // N5
  it("N5: requires the admission white paper once admission is requested or announced", () => {
    for (const field of ["admissionRequestSubmitted", "admissionIntentionAnnounced"] as const) {
      const ids = ruleIds(withAnswers({ role: { isIssuer: true }, token: { [field]: true } }));
      expect(ids, field).toContain("issuer-white-paper-admission-to-trading");
    }
  });

  // N6
  it("N6: applies art. 14 to a free offer with an announced admission intention", () => {
    const answers = withAnswers({
      role: { isIssuer: true },
      token: { isOfferedToPublic: true, isFreeOfCharge: true, admissionIntentionAnnounced: true },
    });
    expect(ruleIds(answers)).toContain("issuer-general-duties");
  });

  // N7
  it("N7: applies art. 14 to a submitted admission request without public offer", () => {
    const answers = withAnswers({ role: { isIssuer: true }, token: { admissionRequestSubmitted: true } });
    expect(ruleIds(answers)).toContain("issuer-general-duties");
  });

  // N8 (garde-fou)
  it("N8: does not apply art. 14 to an announced intention alone", () => {
    const answers = withAnswers({ role: { isIssuer: true }, token: { admissionIntentionAnnounced: true } });
    expect(ruleIds(answers)).not.toContain("issuer-general-duties");
  });
});

describe("evaluateQuestionnaire — CASP authorization", () => {
  it("requires full authorization unless already an authorised entity", () => {
    const needsAuth = withAnswers({ role: { isCASP: true } });
    expect(ruleIds(needsAuth)).toContain("casp-authorization-required");

    const notified = withAnswers({ role: { isCASP: true }, casp: { isAlreadyAuthorisedEntity: true } });
    const notifiedIds = ruleIds(notified);
    expect(notifiedIds).toContain("casp-simplified-notification");
    expect(notifiedIds).not.toContain("casp-authorization-required");
  });

  it("lists the art. 60 notification scope, market operator included", () => {
    const results = evaluateQuestionnaire(
      withAnswers({ role: { isCASP: true }, casp: { isAlreadyAuthorisedEntity: true } })
    );
    const rule = results.find((r) => r.ruleId === "casp-simplified-notification");
    expect(rule, "casp-simplified-notification").toBeDefined();
    expect(rule!.explanation).toBe(
      "Une entité déjà agréée au titre d'un autre texte européen peut fournir des services sur crypto-actifs après simple notification, mais seulement dans un périmètre limité (art. 60 §1 à §6) :\n" +
        "- établissement de crédit : tous les services ;\n" +
        "- dépositaire central de titres : conservation ;\n" +
        "- entreprise d'investissement : les services équivalents à son agrément ;\n" +
        "- établissement de monnaie électronique : conservation et transfert de ses propres jetons de monnaie électronique ;\n" +
        "- société de gestion d'organismes de placement collectif en valeurs mobilières (OPCVM) ou gestionnaire de fonds d'investissement alternatifs (FIA) : réception-transmission d'ordres, conseil, gestion de portefeuille ;\n" +
        "- opérateur de marché : exploitation d'une plateforme de négociation.\n" +
        "Vérifier que le service envisagé entre dans ce périmètre."
    );
  });

  it("adds a service-specific rule per service actually provided", () => {
    const answers = withAnswers({ role: { isCASP: true }, casp: { providesCustody: true } });
    expect(ruleIds(answers)).toContain("casp-custody");
    expect(ruleIds(answers)).not.toContain("casp-exchange");
  });

  it("applies Annex IV minimum capital per service class", () => {
    const cases: Array<[string, string, string]> = [
      ["providesCustody", "casp-custody", "125 000 €"],
      ["providesExchangeForFunds", "casp-exchange", "125 000 €"],
      ["providesAdvice", "casp-advice-portfolio", "50 000 €"],
      ["operatesTradingPlatform", "casp-trading-platform", "150 000 €"],
      ["providesExecutionOfOrders", "casp-execution-placing", "50 000 €"],
    ];
    for (const [service, ruleId, amount] of cases) {
      const results = evaluateQuestionnaire(
        withAnswers({ role: { isCASP: true }, casp: { [service]: true } })
      );
      const rule = results.find((r) => r.ruleId === ruleId);
      expect(rule, ruleId).toBeDefined();
      expect(rule!.obligations[0]).toBe(`Fonds propres minimaux indicatifs : ${amount}`);
    }
  });

  it("cites the right MiCA articles for CASP services", () => {
    const cases: Array<[string, string, string]> = [
      ["providesExchangeForFunds", "casp-exchange", "Art. 77, Annexe IV (approximatif)"],
      ["operatesTradingPlatform", "casp-trading-platform", "Art. 76, Annexe IV (approximatif)"],
      ["providesExecutionOfOrders", "casp-execution-placing", "Art. 78, 79, 80, 82, Annexe IV (approximatif)"],
      ["providesAdvice", "casp-advice-portfolio", "Art. 81, Annexe IV (approximatif)"],
    ];
    for (const [service, ruleId, articleRef] of cases) {
      const results = evaluateQuestionnaire(
        withAnswers({ role: { isCASP: true }, casp: { [service]: true } })
      );
      const rule = results.find((r) => r.ruleId === ruleId);
      expect(rule, ruleId).toBeDefined();
      expect(rule!.articleRef).toBe(articleRef);
    }
  });

  it("applies general CASP conduct duties to any CASP, independent of services", () => {
    expect(ruleIds(withAnswers({ role: { isCASP: true } }))).toContain("casp-general-conduct");
  });

  it("does not apply any CASP rule to a non-CASP", () => {
    const ids = ruleIds(withAnswers({ role: { isCASP: false } }));
    expect(ids.filter((id) => id.startsWith("casp-"))).toEqual([]);
  });

  // P1
  it("P1: a CASP holding a free publicly offered crypto-asset in custody gets the art. 4§5 exemption rule", () => {
    const answers = withAnswers({
      role: { isCASP: true },
      token: { isOfferedToPublic: true, isFreeOfCharge: true },
      casp: { providesCustody: true },
    });
    const ids = ruleIds(answers);
    expect(ids).toContain("casp-custody-transfer-exempt-art4-5");
    expect(ids).toContain("casp-authorization-required");
    expect(ids).toContain("casp-custody");
  });

  // P2
  it("P2: a CASP transferring an operational utility token offered to the public gets the art. 4§5 exemption rule", () => {
    const answers = withAnswers({
      role: { isCASP: true },
      token: { isOfferedToPublic: true, isUtilityToken: true, utilityGoodOrServiceOperational: true },
      casp: { providesTransferService: true },
    });
    expect(ruleIds(answers)).toContain("casp-custody-transfer-exempt-art4-5");
  });

  // P3
  it("P3: the art. 4§5 exemption rule carries the validated texts", () => {
    const answers = withAnswers({
      role: { isCASP: true },
      token: { isOfferedToPublic: true, isFreeOfCharge: true },
      casp: { providesCustody: true },
    });
    const rule = evaluateQuestionnaire(answers).find((r) => r.ruleId === "casp-custody-transfer-exempt-art4-5");
    expect(rule, "casp-custody-transfer-exempt-art4-5").toBeDefined();
    expect(rule!.articleRef).toBe("Art. 4§5 (approximatif)");
    expect(rule!.title).toBe("Conservation et transfert d'un crypto-actif exclu : agrément CASP non requis");
    expect(rule!.label).toBe(
      "Conservation ou transfert de ce crypto-actif exclu par l'art. 4§3 : pas d'agrément CASP requis pour ces services"
    );
    expect(rule!.verdict).toBe("not_applicable");
    expect(rule!.obligations).toEqual([
      "Pas d'agrément CASP (art. 59) requis pour conserver et administrer ce crypto-actif pour le compte de clients, ni pour fournir des services de transfert le concernant (art. 4§5)",
      "La dispense tombe s'il existe une autre offre au public du même crypto-actif qui n'est pas exclue, ou si ce crypto-actif est admis à la négociation (art. 4§5)",
      "Les autres règles CASP affichées restent valables pour vos autres services et pour les autres crypto-actifs",
    ]);
    expect(rule!.explanation).toBe(
      "L'art. 4§5 dispense d'agrément CASP la conservation et l'administration pour le compte de clients, ainsi que les services de transfert, pour un crypto-actif dont l'offre au public est exclue par l'art. 4§3 (ici : offre gratuite, art. 4§3 a, ou jeton utilitaire donnant accès à un bien ou service qui existe déjà, art. 4§3 c). Le questionnaire ne demande pas s'il existe une autre offre au public non exclue du même crypto-actif : à vérifier. L'agrément d'un prestataire ne dépend pas d'un seul crypto-actif : cette dispense ne vaut que pour celui décrit ici."
    );
  });

  // P4 (garde-fou)
  it("P4: the art. 4§5 exemption falls once admission is announced, requested or obtained", () => {
    const base = {
      role: { isCASP: true },
      token: { isOfferedToPublic: true, isFreeOfCharge: true },
      casp: { providesCustody: true },
    };
    for (const field of [
      "isAdmittedToTradingPlatform",
      "admissionRequestSubmitted",
      "admissionIntentionAnnounced",
    ]) {
      const ids = ruleIds(withAnswers({ ...base, token: { ...base.token, [field]: true } }));
      expect(ids, field).not.toContain("casp-custody-transfer-exempt-art4-5");
    }
  });

  // P5 (garde-fou)
  it("P5: no art. 4§5 exemption for a paid public offer", () => {
    const answers = withAnswers({
      role: { isCASP: true },
      token: { isOfferedToPublic: true, isFreeOfCharge: false },
      casp: { providesCustody: true },
    });
    expect(ruleIds(answers)).not.toContain("casp-custody-transfer-exempt-art4-5");
  });

  // P6 (garde-fou)
  it("P6: no art. 4§5 exemption when the CASP only exchanges against funds", () => {
    const answers = withAnswers({
      role: { isCASP: true },
      token: { isOfferedToPublic: true, isFreeOfCharge: true },
      casp: { providesExchangeForFunds: true },
    });
    expect(ruleIds(answers)).not.toContain("casp-custody-transfer-exempt-art4-5");
  });

  // P7 (garde-fou, D42)
  it("P7: no art. 4§5 exemption when the free token is not offered to the public", () => {
    const answers = withAnswers({
      role: { isCASP: true },
      token: { isOfferedToPublic: false, isFreeOfCharge: true },
      casp: { providesCustody: true },
    });
    expect(ruleIds(answers)).not.toContain("casp-custody-transfer-exempt-art4-5");
  });
});

describe("evaluateQuestionnaire — market abuse", () => {
  it("is not applicable when the token isn't admitted to trading", () => {
    const ids = ruleIds(withAnswers({}));
    expect(ids).toContain("market-abuse-not-applicable");
    expect(ids).not.toContain("market-abuse-scope");
  });

  it("applies the full set of prohibitions once admitted to trading", () => {
    const ids = ruleIds(withAnswers({ token: { isAdmittedToTradingPlatform: true } }));
    expect(ids).toEqual(
      expect.arrayContaining([
        "market-abuse-scope",
        "market-abuse-insider-dealing",
        "market-abuse-unlawful-disclosure",
        "market-abuse-manipulation",
      ])
    );
  });

  it("adds the issuer disclosure duty only when the issuer is also the caller", () => {
    const asIssuer = withAnswers({ role: { isIssuer: true }, token: { isAdmittedToTradingPlatform: true } });
    expect(ruleIds(asIssuer)).toContain("market-abuse-issuer-disclosure");

    const notIssuer = withAnswers({ token: { isAdmittedToTradingPlatform: true } });
    expect(ruleIds(notIssuer)).not.toContain("market-abuse-issuer-disclosure");
  });

  // Q1
  it("Q1: adds the art. 88 duty for an offeror or admission applicant of an admitted token", () => {
    const answers = withAnswers({
      role: { isOfferorOrAdmissionApplicant: true },
      token: { isAdmittedToTradingPlatform: true },
    });
    expect(ruleIds(answers)).toContain("market-abuse-issuer-disclosure");
  });

  // Q2
  it("Q2: adds the art. 88 duty for an offeror or admission applicant once an admission request is submitted", () => {
    const answers = withAnswers({
      role: { isOfferorOrAdmissionApplicant: true },
      token: { admissionRequestSubmitted: true },
    });
    expect(ruleIds(answers)).toContain("market-abuse-issuer-disclosure");
  });

  // Q3 (garde-fou)
  it("Q3: the art. 88 duty needs an admission or an admission request, not an announced intention", () => {
    const noAdmission = withAnswers({ role: { isOfferorOrAdmissionApplicant: true } });
    expect(ruleIds(noAdmission)).not.toContain("market-abuse-issuer-disclosure");

    const intentionOnly = withAnswers({
      role: { isOfferorOrAdmissionApplicant: true },
      token: { admissionIntentionAnnounced: true },
    });
    expect(ruleIds(intentionOnly)).not.toContain("market-abuse-issuer-disclosure");
  });

  // Q4
  it("Q4: carries the exact art. 88 texts", () => {
    const results = evaluateQuestionnaire(
      withAnswers({ role: { isIssuer: true }, token: { isAdmittedToTradingPlatform: true } })
    );
    const rule = results.find((r) => r.ruleId === "market-abuse-issuer-disclosure");
    expect(rule).toBeDefined();
    expect(rule!.articleRef).toBe("Art. 88 (approximatif)");
    expect(rule!.title).toBe(
      "Publication des informations privilégiées (émetteur, offreur ou demandeur d'admission)"
    );
    expect(rule!.label).toBe(
      "Obligation de rendre publiques dès que possible les informations privilégiées qui vous concernent directement"
    );
    expect(rule!.obligations).toEqual([
      "Rendre publiques dès que possible les informations privilégiées visées à l'art. 87 qui vous concernent directement (art. 88§1)",
      "Ne pas combiner cette publication avec la commercialisation de vos activités (art. 88§1)",
      "Afficher ces informations sur votre site internet et les y conserver au moins cinq ans (art. 88§1)",
      "Report possible, sous votre responsabilité, seulement si les trois conditions de l'art. 88§2 sont réunies ; informer ensuite l'autorité compétente et lui expliquer par écrit comment elles l'ont été, immédiatement après la publication (art. 88§3)",
    ]);
    expect(rule!.explanation).toBe(
      "L'art. 88 impose cette publication aux émetteurs, aux offreurs et aux personnes qui demandent l'admission à la négociation, pour un crypto-actif admis à la négociation ou faisant l'objet d'une demande d'admission. Elle s'ajoute aux interdictions générales du titre VI. Le report n'est possible que si une publication immédiate est susceptible de porter atteinte à vos intérêts légitimes, si le retard n'est pas susceptible d'induire le public en erreur et si vous pouvez assurer la confidentialité de l'information. Un État membre peut prévoir que l'explication écrite ne soit fournie que sur demande de l'autorité."
    );
  });

  // Q5 (garde-fou)
  it("Q5: a CASP alone does not get the art. 88 duty", () => {
    const answers = withAnswers({ role: { isCASP: true }, token: { isAdmittedToTradingPlatform: true } });
    expect(ruleIds(answers)).not.toContain("market-abuse-issuer-disclosure");
  });

  it("applies Title VI from the token-step answer alone", () => {
    const ids = ruleIds(
      withAnswers({
        token: { isAdmittedToTradingPlatform: true },
        marketAbuse: { tokenAdmittedToTradingPlatform: false },
      })
    );
    expect(ids).toContain("market-abuse-scope");
    expect(ids).not.toContain("market-abuse-not-applicable");
  });

  it("ignores the legacy market-abuse field", () => {
    const ids = ruleIds(
      withAnswers({
        token: { isAdmittedToTradingPlatform: false },
        marketAbuse: { tokenAdmittedToTradingPlatform: true },
      })
    );
    expect(ids).toContain("market-abuse-not-applicable");
    expect(ids).not.toContain("market-abuse-scope");
  });

  // N10
  it("N10: applies Title VI once an admission request is submitted (art. 86§1)", () => {
    const ids = ruleIds(withAnswers({ token: { admissionRequestSubmitted: true } }));
    expect(ids).toEqual(
      expect.arrayContaining([
        "market-abuse-scope",
        "market-abuse-insider-dealing",
        "market-abuse-unlawful-disclosure",
        "market-abuse-manipulation",
      ])
    );
    expect(ids).not.toContain("market-abuse-not-applicable");

    const asIssuer = withAnswers({ role: { isIssuer: true }, token: { admissionRequestSubmitted: true } });
    expect(ruleIds(asIssuer)).toContain("market-abuse-issuer-disclosure");
  });

  // N11 (garde-fou)
  it("N11: an announced intention alone does not trigger Title VI", () => {
    const ids = ruleIds(withAnswers({ token: { admissionIntentionAnnounced: true } }));
    expect(ids).toContain("market-abuse-not-applicable");
    expect(ids).not.toContain("market-abuse-scope");
  });

  // N12
  it("N12: carries the exact Title VI texts", () => {
    const notApplicable = evaluateQuestionnaire(withAnswers({})).find(
      (r) => r.ruleId === "market-abuse-not-applicable"
    );
    expect(notApplicable).toBeDefined();
    expect(notApplicable!.label).toBe(
      "Jeton ni admis à la négociation, ni objet d'une demande d'admission : Titre VI non applicable"
    );
    expect(notApplicable!.explanation).toBe(
      "Le régime d'abus de marché de MiCA (Titre VI) s'applique aux crypto-actifs admis à la négociation ou pour lesquels une demande d'admission à la négociation a été présentée (art. 86§1). Sans admission ni demande, ce volet ne s'applique pas encore ; une simple annonce d'intention ne suffit pas."
    );

    const results = evaluateQuestionnaire(
      withAnswers({ role: { isIssuer: true }, token: { admissionRequestSubmitted: true } })
    );
    const scope = results.find((r) => r.ruleId === "market-abuse-scope");
    expect(scope).toBeDefined();
    expect(scope!.label).toBe("Jeton admis à la négociation ou objet d'une demande d'admission : Titre VI applicable");
    expect(scope!.explanation).toBe(
      "Dès qu'un crypto-actif est admis à la négociation, ou qu'une demande d'admission à la négociation a été présentée (art. 86§1), les interdictions d'abus de marché du Titre VI s'appliquent à toute personne (pas seulement à l'émetteur ou au CASP)."
    );
    expect(results.find((r) => r.ruleId === "market-abuse-insider-dealing")?.explanation).toBe(
      "Toute personne disposant d'une information privilégiée sur un crypto-actif admis à la négociation, ou faisant l'objet d'une demande d'admission, est soumise à cette interdiction, qu'elle soit interne à l'émetteur ou non."
    );
    expect(results.find((r) => r.ruleId === "market-abuse-issuer-disclosure")?.explanation).toBe(
      "L'art. 88 impose cette publication aux émetteurs, aux offreurs et aux personnes qui demandent l'admission à la négociation, pour un crypto-actif admis à la négociation ou faisant l'objet d'une demande d'admission. Elle s'ajoute aux interdictions générales du titre VI. Le report n'est possible que si une publication immédiate est susceptible de porter atteinte à vos intérêts légitimes, si le retard n'est pas susceptible d'induire le public en erreur et si vous pouvez assurer la confidentialité de l'information. Un État membre peut prévoir que l'explication écrite ne soit fournie que sur demande de l'autorité."
    );
  });
});

describe("evaluateQuestionnaire — article references", () => {
  it("cites the corrected MiCA articles", () => {
    const cases: Array<[string, QuestionnaireAnswers, string]> = [
      [
        "classification-excluded-nft",
        withAnswers({ token: { isNFTUnique: true, isFinancialInstrument: false } }),
        "Art. 2§3 (approximatif)",
      ],
      [
        "issuer-free-of-charge-exemption",
        withAnswers({
          role: { isIssuer: true },
          token: { isFreeOfCharge: true, referencesSingleFiatCurrency: false, referencesMultipleAssetsOrBasket: false },
        }),
        "Art. 4§3 a) (approximatif)",
      ],
      [
        "market-abuse-scope",
        withAnswers({ token: { isAdmittedToTradingPlatform: true } }),
        "Art. 86 (approximatif)",
      ],
      [
        "market-abuse-not-applicable",
        withAnswers({ token: { isAdmittedToTradingPlatform: false } }),
        "Art. 86 (approximatif)",
      ],
      [
        // garde-fou : l'art. 88 reste la publication d'informations privilégiées
        "market-abuse-issuer-disclosure",
        withAnswers({ role: { isIssuer: true }, token: { isAdmittedToTradingPlatform: true } }),
        "Art. 88 (approximatif)",
      ],
    ];
    for (const [ruleId, answers, articleRef] of cases) {
      const rule = evaluateQuestionnaire(answers).find((r) => r.ruleId === ruleId);
      expect(rule, ruleId).toBeDefined();
      expect(rule!.articleRef).toBe(articleRef);
    }
  });
});
