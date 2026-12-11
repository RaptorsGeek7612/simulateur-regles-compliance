export interface FieldMeta {
  label: string;
  help?: string;
}

export const tokenFieldMeta: Record<string, FieldMeta> = {
  isFinancialInstrument: {
    label: "Instrument financier (MiFID II)",
    help: "Si oui, le jeton est hors champ MiCA (art. 2§4) : c'est le droit des marchés financiers classique qui s'applique.",
  },
  isNFTUnique: {
    label: "Unique et non fongible (NFT au sens strict)",
    help: "Une collection quasi-identique en grande série peut être requalifiée en crypto-actif fongible.",
  },
  referencesSingleFiatCurrency: {
    label: "Référence une seule monnaie fiat ayant cours légal",
    help: "Candidat jeton de monnaie électronique (EMT).",
  },
  referencesMultipleAssetsOrBasket: {
    label: "Référence plusieurs actifs, une matière première ou un panier",
    help: "Candidat jeton se référant à un actif (ART).",
  },
  grantsClaimOnIssuer: {
    label: "Confère une créance sur l'émetteur",
    help: "Mécanisme de stabilisation typique des EMT/ART.",
  },
  isUtilityToken: {
    label: "Jeton utilitaire (donne accès à un bien ou service)",
  },
  utilityGoodOrServiceOperational: {
    label: "Le bien ou service existe déjà (ou est déjà opérationnel)",
    help: "Condition de l'exclusion du titre II pour un jeton utilitaire (art. 4§3 c). Elle tombe si l'admission à la négociation est annoncée, demandée ou obtenue (art. 4§4).",
  },
  utilityUsableOnlyOnIssuerPlatform: {
    label: "Utilisable uniquement sur la plateforme/l'écosystème de l'émetteur",
    help: "Information seulement : cette réponse n'entre plus dans la classification (l'art. 4§3 c ne pose pas cette condition ; elle se rapproche plutôt du réseau limité de commerçants de l'art. 4§3 d, non posé par le questionnaire).",
  },
  isOfferedToPublic: {
    label: "Offert au public",
  },
  isAdmittedToTradingPlatform: {
    label: "Admis à la négociation sur une plateforme",
  },
  admissionRequestSubmitted: {
    label: "Une demande d'admission à la négociation a été présentée",
    help: "Le titre VI (abus de marché) s'applique dès la demande (art. 86§1). Pour un crypto-actif autre qu'un ART ou un EMT, un livre blanc doit être rédigé, notifié et publié avant de la présenter (art. 5§1).",
  },
  admissionIntentionAnnounced: {
    label: "L'offreur a annoncé son intention de demander l'admission à la négociation",
    help: "Une simple annonce fait tomber les exclusions des §2 et §3 de l'art. 4 (art. 4§4), mais ne déclenche pas le titre VI.",
  },
  offerValueEUR12m: {
    label: "Valeur cumulée de l'offre sur 12 mois glissants (EUR)",
  },
  issuerIsCreditInstitution: {
    label: "L'émetteur est un établissement de crédit",
  },
  issuerIsEMoneyInstitution: {
    label: "L'émetteur est un établissement de monnaie électronique",
  },
  averageOutstandingValueEUR: {
    label: "Valeur moyenne en circulation (EUR)",
    help: "Sert à la dispense d'agrément ART (art. 16§2 a) et aux seuils de jeton significatif.",
  },
  numberOfHolders: {
    label: "Nombre de porteurs",
  },
  numberOfTransactionsPerDay: {
    label: "Nombre de transactions par jour",
  },
  isFreeOfCharge: {
    label: "Offert gratuitement",
    help: "Au sens de l'art. 4§3 a). L'offre n'est pas gratuite si l'acheteur doit fournir, ou s'engager à fournir, des données personnelles à l'offreur en échange du crypto-actif, ou si l'offreur reçoit des détenteurs potentiels des frais, des commissions ou des avantages pécuniaires ou non pécuniaires en échange du crypto-actif.",
  },
};

export const caspFieldMeta: Record<string, FieldMeta> = {
  providesCustody: { label: "Conservation pour compte de tiers" },
  providesExchangeForFunds: { label: "Échange contre des fonds" },
  providesExchangeForOtherCrypto: { label: "Échange contre d'autres crypto-actifs" },
  providesExecutionOfOrders: { label: "Exécution d'ordres" },
  providesPlacing: { label: "Placement" },
  providesReceptionAndTransmission: { label: "Réception et transmission d'ordres" },
  providesAdvice: { label: "Conseil" },
  providesPortfolioManagement: { label: "Gestion de portefeuille" },
  providesTransferService: { label: "Service de transfert" },
  operatesTradingPlatform: { label: "Exploitation d'une plateforme de négociation" },
  isAlreadyAuthorisedEntity: {
    label: "Déjà agréé (établissement de crédit / monnaie électronique / entreprise d'investissement)",
    help: "Régime allégé de notification plutôt que d'agrément complet (art. 60).",
  },
};
