import type { Rule } from "../engine/types.js";

/**
 * Agrément et obligations des prestataires de services sur crypto-actifs
 * (CASP — Titre V). Seuils de fonds propres minimaux tirés de
 * l'Annexe IV MiCA (seuils pédagogiques, voir README).
 * La répartition par classe a été vérifiée le 05/12/2026 sur l'annexe IV
 * (Interactive Single Rulebook de l'ESMA) :
 * - classe 1 = 50 000 € : exécution, placement, transfert,
 *   réception-transmission, conseil, gestion de portefeuille ;
 * - classe 2 = 125 000 € : classe 1, plus conservation et échange ;
 * - classe 3 = 150 000 € : classe 2, plus plateforme de négociation.
 * La dispense de l'art. 4§5 (conservation et transfert d'un crypto-actif
 * exclu par l'art. 4§3) fait l'objet d'une règle informative ; elle ne
 * modifie pas les autres règles.
 */
export const caspAuthorizationRules: Rule[] = [
  {
    id: "casp-authorization-required",
    area: "casp_authorization",
    title: "Agrément CASP requis",
    articleRef: "Art. 59 (approximatif)",
    when: {
      all: [
        { field: "role.isCASP", op: "eq", value: true },
        { field: "casp.isAlreadyAuthorisedEntity", op: "eq", value: false },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Agrément CASP requis auprès de l'autorité nationale compétente",
      obligations: [
        "Constituer un dossier d'agrément (programme d'activité, gouvernance, dispositif AML/CFT)",
        "Désigner des dirigeants honorables et compétents (art. 68)",
        "Une fois agréé, passeport européen possible vers les autres États membres (art. 65)",
      ],
      explanation:
        "Fournir un ou plusieurs services sur crypto-actifs au public nécessite en principe un agrément CASP délivré par l'autorité compétente de l'État membre d'origine.",
    },
  },
  {
    id: "casp-simplified-notification",
    area: "casp_authorization",
    title: "Procédure allégée de notification",
    articleRef: "Art. 60 (approximatif)",
    when: {
      all: [
        { field: "role.isCASP", op: "eq", value: true },
        { field: "casp.isAlreadyAuthorisedEntity", op: "eq", value: true },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Procédure allégée : notification plutôt que nouvel agrément",
      obligations: [
        "Notifier l'autorité compétente au moins 40 jours ouvrables avant le début des services",
        "Pas de nouvel agrément CASP complet requis",
      ],
      explanation:
        "Une entité déjà agréée au titre d'un autre texte européen peut fournir des services sur crypto-actifs après simple notification, mais seulement dans un périmètre limité (art. 60 §1 à §6) :\n" +
        "- établissement de crédit : tous les services ;\n" +
        "- dépositaire central de titres : conservation ;\n" +
        "- entreprise d'investissement : les services équivalents à son agrément ;\n" +
        "- établissement de monnaie électronique : conservation et transfert de ses propres jetons de monnaie électronique ;\n" +
        "- société de gestion d'organismes de placement collectif en valeurs mobilières (OPCVM) ou gestionnaire de fonds d'investissement alternatifs (FIA) : réception-transmission d'ordres, conseil, gestion de portefeuille ;\n" +
        "- opérateur de marché : exploitation d'une plateforme de négociation.\n" +
        "Vérifier que le service envisagé entre dans ce périmètre.",
    },
  },
  {
    id: "casp-custody-transfer-exempt-art4-5",
    area: "casp_authorization",
    title: "Conservation et transfert d'un crypto-actif exclu : agrément CASP non requis",
    articleRef: "Art. 4§5 (approximatif)",
    when: {
      all: [
        { field: "role.isCASP", op: "eq", value: true },
        { field: "token.isOfferedToPublic", op: "eq", value: true },
        {
          any: [
            { field: "casp.providesCustody", op: "eq", value: true },
            { field: "casp.providesTransferService", op: "eq", value: true },
          ],
        },
        {
          any: [
            { field: "derived.isUtilityExempt", op: "eq", value: true },
            {
              all: [
                { field: "derived.isOtherCryptoAsset", op: "eq", value: true },
                { field: "token.isFreeOfCharge", op: "eq", value: true },
                { field: "token.isAdmittedToTradingPlatform", op: "eq", value: false },
                { field: "token.admissionRequestSubmitted", op: "eq", value: false },
                { field: "token.admissionIntentionAnnounced", op: "eq", value: false },
              ],
            },
          ],
        },
      ],
    },
    result: {
      verdict: "not_applicable",
      label:
        "Conservation ou transfert de ce crypto-actif exclu par l'art. 4§3 : pas d'agrément CASP requis pour ces services",
      obligations: [
        "Pas d'agrément CASP (art. 59) requis pour conserver et administrer ce crypto-actif pour le compte de clients, ni pour fournir des services de transfert le concernant (art. 4§5)",
        "La dispense tombe s'il existe une autre offre au public du même crypto-actif qui n'est pas exclue, ou si ce crypto-actif est admis à la négociation (art. 4§5)",
        "Les autres règles CASP affichées restent valables pour vos autres services et pour les autres crypto-actifs",
      ],
      explanation:
        "L'art. 4§5 dispense d'agrément CASP la conservation et l'administration pour le compte de clients, ainsi que les services de transfert, pour un crypto-actif dont l'offre au public est exclue par l'art. 4§3 (ici : offre gratuite, art. 4§3 a, ou jeton utilitaire donnant accès à un bien ou service qui existe déjà, art. 4§3 c). Le questionnaire ne demande pas s'il existe une autre offre au public non exclue du même crypto-actif : à vérifier. L'agrément d'un prestataire ne dépend pas d'un seul crypto-actif : cette dispense ne vaut que pour celui décrit ici.",
    },
  },
  {
    id: "casp-custody",
    area: "casp_authorization",
    title: "Service de conservation",
    articleRef: "Art. 75, Annexe IV (approximatif)",
    when: { field: "casp.providesCustody", op: "eq", value: true },
    result: {
      verdict: "applicable",
      label: "Conservation et administration de crypto-actifs pour compte de tiers",
      obligations: [
        "Fonds propres minimaux indicatifs : 125 000 €",
        "Tenir un registre de position par client, restituable à tout moment",
        "Politique de conservation ségréguée des clés / actifs clients",
      ],
      explanation:
        "La conservation pour compte de tiers est l'un des services les plus exigeants en fonds propres et en sauvegarde des actifs clients (art. 70, 75).",
    },
  },
  {
    id: "casp-exchange",
    area: "casp_authorization",
    title: "Service d'échange",
    articleRef: "Art. 77, Annexe IV (approximatif)",
    when: {
      any: [
        { field: "casp.providesExchangeForFunds", op: "eq", value: true },
        { field: "casp.providesExchangeForOtherCrypto", op: "eq", value: true },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Échange de crypto-actifs contre fonds ou contre d'autres crypto-actifs",
      obligations: [
        "Fonds propres minimaux indicatifs : 125 000 €",
        "Publier une politique commerciale non discriminatoire et les prix pratiqués",
        "Exécuter les ordres clients au meilleur prix disponible dans les conditions annoncées",
      ],
      explanation:
        "L'échange pour compte propre (ou l'exécution en tant que contrepartie) impose des règles de transparence des prix et de non-discrimination entre clients.",
    },
  },
  {
    id: "casp-trading-platform",
    area: "casp_authorization",
    title: "Exploitation d'une plateforme de négociation",
    articleRef: "Art. 76, Annexe IV (approximatif)",
    when: { field: "casp.operatesTradingPlatform", op: "eq", value: true },
    result: {
      verdict: "applicable",
      label: "Exploitation d'une plateforme de négociation de crypto-actifs",
      obligations: [
        "Fonds propres minimaux indicatifs : 150 000 €",
        "Règles de fonctionnement transparentes et non discriminatoires, admission des actifs négociés documentée",
        "Transparence pré- et post-négociation, résilience opérationnelle du système d'appariement",
      ],
      explanation:
        "L'exploitation d'une plateforme de négociation est le service le plus proche d'un marché réglementé classique : elle emporte des obligations de transparence de marché spécifiques (Titre V + Titre VI abus de marché).",
    },
  },
  {
    id: "casp-execution-placing",
    area: "casp_authorization",
    title: "Exécution d'ordres / placement",
    articleRef: "Art. 78, 79, 80, 82, Annexe IV (approximatif)",
    when: {
      any: [
        { field: "casp.providesExecutionOfOrders", op: "eq", value: true },
        { field: "casp.providesPlacing", op: "eq", value: true },
        { field: "casp.providesReceptionAndTransmission", op: "eq", value: true },
        { field: "casp.providesTransferService", op: "eq", value: true },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Exécution, placement, réception-transmission ou transfert de crypto-actifs",
      obligations: [
        "Fonds propres minimaux indicatifs : 50 000 €",
        "Politique d'exécution au mieux des intérêts du client, documentée et communiquée",
      ],
      explanation:
        "Ces services d'intermédiation imposent une obligation de meilleure exécution et de transparence sur les éventuels conflits d'intérêts (rémunération de tiers, etc.).",
    },
  },
  {
    id: "casp-advice-portfolio",
    area: "casp_authorization",
    title: "Conseil / gestion de portefeuille",
    articleRef: "Art. 81, Annexe IV (approximatif)",
    when: {
      any: [
        { field: "casp.providesAdvice", op: "eq", value: true },
        { field: "casp.providesPortfolioManagement", op: "eq", value: true },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Conseil en crypto-actifs ou gestion de portefeuille",
      obligations: [
        "Fonds propres minimaux indicatifs : 50 000 €",
        "Évaluer l'adéquation du service au profil du client (connaissances, objectifs, capacité de perte)",
        "Personnel disposant des connaissances et compétences nécessaires",
      ],
      explanation:
        "Le conseil et la gestion de portefeuille exigent une évaluation d'adéquation proche de celle exigée par MiFID II pour les instruments financiers.",
    },
  },
  {
    id: "casp-general-conduct",
    area: "casp_authorization",
    title: "Obligations générales de conduite CASP",
    articleRef: "Art. 66-74 (approximatif)",
    when: { field: "role.isCASP", op: "eq", value: true },
    result: {
      verdict: "applicable",
      label: "Obligations générales applicables à tout CASP",
      obligations: [
        "Agir honnêtement, loyalement et professionnellement dans l'intérêt des clients",
        "Dispositif de gestion des conflits d'intérêts et de traitement des réclamations",
        "Dispositif de lutte contre le blanchiment et le financement du terrorisme (au titre du droit AML applicable)",
        "Résilience opérationnelle numérique (exigences DORA pour les systèmes critiques)",
      ],
      explanation:
        "Indépendamment des services fournis, tout CASP agréé est soumis à un socle commun de règles de conduite et de résilience opérationnelle.",
    },
  },
];
