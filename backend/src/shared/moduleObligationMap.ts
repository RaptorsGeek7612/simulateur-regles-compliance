/**
 * Lien indicatif entre les modules de compliance ERC-3643 (volet on-chain,
 * noms tels que renvoyés par `module.name()` dans onchain/diagnose.ts) et
 * les règles MiCA qu'ils traduisent techniquement (identifiants de
 * `backend/src/rules/*.rules.ts`).
 *
 * Ce n'est PAS une correspondance juridique garantie — un module peut
 * implémenter partiellement une obligation, ou l'implémenter au-delà de ce
 * que MiCA exige. À maintenir à jour manuellement : renommer une règle sans
 * mettre à jour cette table casse le lien silencieusement (voir
 * CONTRIBUTING.md).
 */
export interface ModuleObligationLink {
  /** Nom du module tel qu'exposé par `moduleCheck()`/`name()` on-chain. */
  moduleName: string;
  /** Identifiants de règles MiCA (backend/src/rules/*.rules.ts) que ce module traduit. */
  ruleIds: string[];
  note: string;
}

export const MODULE_OBLIGATION_MAP: ModuleObligationLink[] = [
  {
    moduleName: "MaxHolderCountModule",
    ruleIds: ["issuer-small-offer-exemption"],
    note:
      "Plafonne le nombre de porteurs on-chain : approche technique, imparfaite, de la dispense de livre blanc pour une offre adressée à moins de 150 personnes par État membre (art. 4§2 a). Le module compte des porteurs, tous États confondus, et non les destinataires de l'offre dans chaque État membre.",
  },
  {
    moduleName: "MinimumTicketModule",
    ruleIds: [],
    note:
      "Impose un montant minimal par souscription. MiCA ne prévoit aucune dispense fondée sur un ticket minimum : le seuil de 100 000 € par investisseur vient du règlement Prospectus (UE) 2017/1129, qui vise les valeurs mobilières et non les crypto-actifs relevant de MiCA.",
  },
  {
    moduleName: "LockupModule",
    ruleIds: ["issuer-reserve-of-assets"],
    note:
      "Bloque le transfert pendant une période donnée, utilisé typiquement pour respecter des engagements de conservation liés à la réserve d'actifs ou à un lock-up contractuel, pas une obligation MiCA directe en tant que telle.",
  },
  {
    moduleName: "BlackoutPeriodModule",
    ruleIds: ["market-abuse-insider-dealing", "market-abuse-manipulation"],
    note:
      "Interdit les transferts pendant une fenêtre donnée (ex. avant publication de résultats) : traduction technique des interdictions d'abus de marché du Titre VI.",
  },
  {
    moduleName: "ClaimRequiredModule",
    ruleIds: ["casp-general-conduct"],
    note:
      "Exige une créance ONCHAINID valide avant transfert : outil de connaissance du client (KYC). Cette obligation ne vient pas de l'art. 14 de MiCA mais des règles de lutte contre le blanchiment de capitaux et le financement du terrorisme, auxquelles les prestataires de services sur crypto-actifs sont assujettis ; le lien avec leurs obligations générales est indicatif.",
  },
];

export function findLinksForRule(ruleId: string): ModuleObligationLink[] {
  return MODULE_OBLIGATION_MAP.filter((link) => link.ruleIds.includes(ruleId));
}

export function findLinksForModule(moduleName: string): ModuleObligationLink | undefined {
  return MODULE_OBLIGATION_MAP.find((link) => link.moduleName === moduleName);
}
