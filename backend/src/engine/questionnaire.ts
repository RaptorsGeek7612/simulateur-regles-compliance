/**
 * Réponses au questionnaire MiCA. C'est le "scenario" évalué par evaluateCondition()
 * contre les règles de backend/src/rules/*.rules.ts — mêmes notations pointées
 * ("token.isUtilityToken") que celles attendues par Condition.field.
 */
export interface QuestionnaireAnswers {
  role: {
    isIssuer: boolean;
    isCASP: boolean;
    /** Offreur d'un crypto-actif, ou personne qui demande son admission à la négociation (art. 88§1). */
    isOfferorOrAdmissionApplicant: boolean;
  };
  token: {
    /** Instrument financier au sens MiFID II : hors périmètre MiCA (art. 2§4). */
    isFinancialInstrument: boolean;
    /** Unique et non fongible (NFT au sens strict) : en principe hors périmètre (art. 2§3). */
    isNFTUnique: boolean;
    /** Référence une seule monnaie fiat officielle → candidat jeton de monnaie électronique (EMT). */
    referencesSingleFiatCurrency: boolean;
    /** Référence plusieurs actifs/un panier/une matière première → candidat jeton se référant à un actif (ART). */
    referencesMultipleAssetsOrBasket: boolean;
    /** Confère une créance sur l'émetteur (mécanisme de stabilisation). */
    grantsClaimOnIssuer: boolean;
    /** Donne accès à un bien/service (jeton utilitaire). */
    isUtilityToken: boolean;
    /** Le bien ou service auquel le jeton donne accès existe déjà ou est déjà opérationnel (art. 4§3 c). */
    utilityGoodOrServiceOperational: boolean;
    /**
     * Ancien champ, conservé pour compatibilité : utilisable uniquement sur la plateforme/l'écosystème de
     * l'émetteur. N'entre plus dans la dérivation de l'exclusion (art. 4§3 c ne pose pas cette condition) ;
     * elle se rapproche plutôt du réseau limité de commerçants de l'art. 4§3 d), que le questionnaire ne pose pas.
     */
    utilityUsableOnlyOnIssuerPlatform: boolean;
    isOfferedToPublic: boolean;
    isAdmittedToTradingPlatform: boolean;
    /** Une demande d'admission à la négociation a été présentée (art. 5§1, art. 86§1). */
    admissionRequestSubmitted: boolean;
    /** L'offreur, ou une personne agissant pour son compte, a fait connaître son intention de demander l'admission à la négociation (art. 4§4). */
    admissionIntentionAnnounced: boolean;
    /** Valeur cumulée de l'offre sur 12 mois glissants, en euros. */
    offerValueEUR12m: number;
    issuerIsCreditInstitution: boolean;
    issuerIsEMoneyInstitution: boolean;
    /** Valeur moyenne en circulation, en euros — sert à la dispense d'agrément ART (art. 16§2 a) et aux seuils "significatif". */
    averageOutstandingValueEUR: number;
    numberOfHolders: number;
    numberOfTransactionsPerDay: number;
    /** Offert gratuitement au sens de l'art. 4§3 a) : aucune donnée personnelle à fournir, ou à s'engager à fournir, à l'offreur, ni frais, commissions ou avantages pécuniaires ou non pécuniaires reçus des détenteurs potentiels, en échange du crypto-actif. */
    isFreeOfCharge: boolean;
  };
  casp: {
    providesCustody: boolean;
    providesExchangeForFunds: boolean;
    providesExchangeForOtherCrypto: boolean;
    providesExecutionOfOrders: boolean;
    providesPlacing: boolean;
    providesReceptionAndTransmission: boolean;
    providesAdvice: boolean;
    providesPortfolioManagement: boolean;
    providesTransferService: boolean;
    operatesTradingPlatform: boolean;
    /** Établissement de crédit / de monnaie électronique / entreprise d'investissement déjà agréé (art. 60). */
    isAlreadyAuthorisedEntity: boolean;
  };
  marketAbuse: {
    /** Ancien champ, conservé pour compatibilité de l'API : n'entre plus dans le calcul. Les règles d'abus de marché (titre VI, art. 86§1) lisent token.isAdmittedToTradingPlatform et token.admissionRequestSubmitted. */
    tokenAdmittedToTradingPlatform: boolean;
  };
}

export const EMPTY_QUESTIONNAIRE: QuestionnaireAnswers = {
  role: { isIssuer: false, isCASP: false, isOfferorOrAdmissionApplicant: false },
  token: {
    isFinancialInstrument: false,
    isNFTUnique: false,
    referencesSingleFiatCurrency: false,
    referencesMultipleAssetsOrBasket: false,
    grantsClaimOnIssuer: false,
    isUtilityToken: false,
    utilityGoodOrServiceOperational: false,
    utilityUsableOnlyOnIssuerPlatform: false,
    isOfferedToPublic: false,
    isAdmittedToTradingPlatform: false,
    admissionRequestSubmitted: false,
    admissionIntentionAnnounced: false,
    offerValueEUR12m: 0,
    issuerIsCreditInstitution: false,
    issuerIsEMoneyInstitution: false,
    averageOutstandingValueEUR: 0,
    numberOfHolders: 0,
    numberOfTransactionsPerDay: 0,
    isFreeOfCharge: false,
  },
  casp: {
    providesCustody: false,
    providesExchangeForFunds: false,
    providesExchangeForOtherCrypto: false,
    providesExecutionOfOrders: false,
    providesPlacing: false,
    providesReceptionAndTransmission: false,
    providesAdvice: false,
    providesPortfolioManagement: false,
    providesTransferService: false,
    operatesTradingPlatform: false,
    isAlreadyAuthorisedEntity: false,
  },
  marketAbuse: { tokenAdmittedToTradingPlatform: false },
};
