import { describe, expect, it } from "vitest";
import { findLinksForModule, findLinksForRule, MODULE_OBLIGATION_MAP } from "../shared/moduleObligationMap.js";

const NOTE_MAX =
  "Plafonne le nombre de porteurs on-chain : approche technique, imparfaite, de la dispense de livre blanc pour une offre adressée à moins de 150 personnes par État membre (art. 4§2 a). Le module compte des porteurs, tous États confondus, et non les destinataires de l'offre dans chaque État membre.";
const NOTE_TICKET =
  "Impose un montant minimal par souscription. MiCA ne prévoit aucune dispense fondée sur un ticket minimum : le seuil de 100 000 € par investisseur vient du règlement Prospectus (UE) 2017/1129, qui vise les valeurs mobilières et non les crypto-actifs relevant de MiCA.";
const NOTE_CLAIM =
  "Exige une créance ONCHAINID valide avant transfert : outil de connaissance du client (KYC). Cette obligation ne vient pas de l'art. 14 de MiCA mais des règles de lutte contre le blanchiment de capitaux et le financement du terrorisme, auxquelles les prestataires de services sur crypto-actifs sont assujettis ; le lien avec leurs obligations générales est indicatif.";

describe("MODULE_OBLIGATION_MAP", () => {
  it("has no duplicate module names", () => {
    const names = MODULE_OBLIGATION_MAP.map((l) => l.moduleName);
    expect(new Set(names).size).toBe(names.length);
  });

  it("gives every link a non-empty note and a rule id list", () => {
    for (const link of MODULE_OBLIGATION_MAP) {
      expect(Array.isArray(link.ruleIds)).toBe(true);
      expect(link.note.length).toBeGreaterThan(0);
    }
  });

  it("has MinimumTicketModule as the only module without any MiCA rule", () => {
    expect(MODULE_OBLIGATION_MAP.filter((l) => l.ruleIds.length === 0).map((l) => l.moduleName)).toEqual(["MinimumTicketModule"]);
  });
});

describe("findLinksForModule", () => {
  it("finds the link for a known module", () => {
    const link = findLinksForModule("ClaimRequiredModule");
    expect(link?.ruleIds).toContain("casp-general-conduct");
  });

  it("links MaxHolderCountModule to the small-offer exemption only", () => {
    expect(findLinksForModule("MaxHolderCountModule")).toEqual({
      moduleName: "MaxHolderCountModule",
      ruleIds: ["issuer-small-offer-exemption"],
      note: NOTE_MAX,
    });
  });

  it("links MinimumTicketModule to no MiCA rule", () => {
    expect(findLinksForModule("MinimumTicketModule")).toEqual({
      moduleName: "MinimumTicketModule",
      ruleIds: [],
      note: NOTE_TICKET,
    });
  });

  it("links ClaimRequiredModule to casp-general-conduct only", () => {
    expect(findLinksForModule("ClaimRequiredModule")).toEqual({
      moduleName: "ClaimRequiredModule",
      ruleIds: ["casp-general-conduct"],
      note: NOTE_CLAIM,
    });
  });

  it("returns undefined for an unknown module", () => {
    expect(findLinksForModule("SomeUnknownModule")).toBeUndefined();
  });
});

describe("findLinksForRule", () => {
  it("finds every module that translates a given rule", () => {
    expect(findLinksForRule("issuer-small-offer-exemption").map((l) => l.moduleName)).toEqual(["MaxHolderCountModule"]);
  });

  it("no longer links the removed rules to any module", () => {
    expect(findLinksForRule("issuer-authorization-art-exempt")).toEqual([]);
    expect(findLinksForRule("issuer-authorization-art")).toEqual([]);
    expect(findLinksForRule("issuer-general-duties")).toEqual([]);
  });

  it("returns an empty array for a rule with no on-chain translation", () => {
    expect(findLinksForRule("classification-emt")).toEqual([]);
  });
});
