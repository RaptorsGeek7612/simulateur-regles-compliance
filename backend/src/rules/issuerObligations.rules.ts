import type { Rule } from "../engine/types.js";

/**
 * Obligations d'émetteur. Seuils chiffrés simplifiés à des fins pédagogiques
 * (voir disclaimer du README) — l'art. 16 MiCA prévoit deux voies de dispense
 * alternatives (valeur moyenne en circulation ≤ 5 000 000 € sur 12 mois, OU
 * offre/détention réservée aux investisseurs qualifiés), seule la première voie (valeur moyenne en circulation) est testée ici.
 * MiCA prévoit aussi des dispenses de livre blanc pour une offre à moins de
 * 150 personnes par État membre (art. 4§2 a) et pour une offre réservée aux
 * investisseurs qualifiés (art. 4§2 c) ; le questionnaire ne les pose pas
 * encore. Le « ticket ≥ 100 000 € » relève du règlement Prospectus (UE)
 * 2017/1129, pas de MiCA.
 * Les règles art. 5 et art. 14 visent aussi la personne qui demande l'admission
 * (role.isOfferorOrAdmissionApplicant), dès que la demande est présentée ou
 * l'admission obtenue.
 */
export const issuerObligationsRules: Rule[] = [
  {
    id: "issuer-general-duties",
    area: "issuer_obligations",
    title: "Obligations générales de l'offreur (autre crypto-actif)",
    articleRef: "Art. 14 (approximatif)",
    when: {
      all: [
        {
          any: [
            { field: "role.isIssuer", op: "eq", value: true },
            {
              all: [
                { field: "role.isOfferorOrAdmissionApplicant", op: "eq", value: true },
                {
                  any: [
                    { field: "token.isAdmittedToTradingPlatform", op: "eq", value: true },
                    { field: "token.admissionRequestSubmitted", op: "eq", value: true },
                  ],
                },
              ],
            },
          ],
        },
        { field: "derived.isOtherCryptoAsset", op: "eq", value: true },
        {
          any: [
            { field: "token.isOfferedToPublic", op: "eq", value: true },
            { field: "token.isAdmittedToTradingPlatform", op: "eq", value: true },
            { field: "token.admissionRequestSubmitted", op: "eq", value: true },
          ],
        },
        {
          any: [
            { field: "token.isFreeOfCharge", op: "eq", value: false },
            { field: "token.isAdmittedToTradingPlatform", op: "eq", value: true },
            { field: "token.admissionRequestSubmitted", op: "eq", value: true },
            { field: "token.admissionIntentionAnnounced", op: "eq", value: true },
          ],
        },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Obligations de conduite de l'art. 14 (offre au public ou admission à la négociation)",
      obligations: [
        "Agir de manière honnête, loyale et professionnelle (art. 14§1 a)",
        "Communiquer avec les détenteurs actuels et potentiels de manière loyale, claire et non trompeuse (art. 14§1 b)",
        "Détecter, prévenir, gérer et communiquer les conflits d'intérêts (art. 14§1 c)",
        "Maintenir des systèmes et protocoles d'accès de sécurité conformes aux normes appropriées de l'Union (art. 14§1 d)",
        "Agir au mieux des intérêts des détenteurs et les traiter sur un pied d'égalité ; traitement préférentiel seulement s'il est annoncé dans le livre blanc et, le cas échéant, dans les communications commerciales (art. 14§2)",
        "En cas d'annulation d'une offre au public, restituer les fonds collectés dans un délai de 25 jours calendaires (art. 14§3)",
      ],
      explanation:
        "L'art. 14 impose ces obligations aux offreurs et aux personnes qui demandent l'admission à la négociation d'un crypto-actif autre qu'un ART ou un EMT. Elles valent aussi pour une petite offre dispensée de livre blanc (art. 4§2). Elles ne s'appliquent pas à une offre exclue du titre II (offre gratuite, art. 4§3 a ; jeton utilitaire donnant accès à un bien ou service qui existe déjà, art. 4§3 c), sauf si l'admission à la négociation est annoncée, demandée ou obtenue (art. 4§4).",
    },
  },
  {
    id: "issuer-general-duties-art",
    area: "issuer_obligations",
    title: "Obligations générales de l'émetteur d'ART",
    articleRef: "Art. 27 (approximatif)",
    when: {
      all: [
        { field: "role.isIssuer", op: "eq", value: true },
        { field: "derived.isART", op: "eq", value: true },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Obligations de conduite de l'émetteur d'un jeton se référant à un ou des actifs",
      obligations: [
        "Agir de manière honnête, loyale et professionnelle (art. 27§1)",
        "Communiquer avec les détenteurs actuels et potentiels de manière loyale, claire et non trompeuse (art. 27§1)",
        "Agir au mieux des intérêts des détenteurs et les traiter sur un pied d'égalité ; traitement préférentiel seulement s'il est annoncé dans le livre blanc et, le cas échéant, dans les communications commerciales (art. 27§2)",
      ],
      explanation:
        "Pour un jeton se référant à un ou des actifs (ART), les obligations de conduite viennent de l'art. 27 et non de l'art. 14, qui ne vise que les autres crypto-actifs. D'autres articles du titre III complètent ces obligations ; le simulateur ne les reprend pas tous.",
    },
  },
  {
    id: "issuer-general-duties-emt",
    area: "issuer_obligations",
    title: "Obligations générales de l'émetteur d'EMT",
    articleRef: "Art. 48§4 (approximatif)",
    when: {
      all: [
        { field: "role.isIssuer", op: "eq", value: true },
        { field: "derived.isEMT", op: "eq", value: true },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Émetteur d'un jeton de monnaie électronique : règles de la monnaie électronique applicables",
      obligations: [
        "Appliquer les titres II et III de la directive 2009/110/CE (monnaie électronique), sauf disposition contraire du titre IV de MiCA",
      ],
      explanation:
        "Les jetons de monnaie électronique sont réputés être de la monnaie électronique (art. 48). L'art. 14 ne vise que les autres crypto-actifs et l'art. 27 les ART : pour un EMT, les obligations passent par la directive 2009/110/CE et par les art. 48 à 58 du titre IV, que le simulateur ne reprend qu'en partie.",
    },
  },
  {
    id: "issuer-white-paper-other-crypto-asset",
    area: "issuer_obligations",
    title: "Livre blanc requis (autre crypto-actif)",
    articleRef: "Art. 6, 8 (approximatif)",
    when: {
      all: [
        { field: "role.isIssuer", op: "eq", value: true },
        { field: "derived.isOtherCryptoAsset", op: "eq", value: true },
        { field: "token.isOfferedToPublic", op: "eq", value: true },
        { field: "token.isFreeOfCharge", op: "eq", value: false },
        { field: "token.offerValueEUR12m", op: "gte", value: 1_000_000 },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Publication d'un livre blanc requise avant l'offre",
      obligations: [
        "Rédiger un livre blanc conforme à l'Annexe I",
        "Le notifier à l'autorité compétente au moins 20 jours ouvrables avant publication",
        "Assumer la responsabilité civile de son contenu",
      ],
      explanation:
        "Offre au public payante d'un crypto-actif hors EMT/ART, au-dessus du seuil de dispense de 1 000 000 € sur 12 mois glissants (art. 4§2) : un livre blanc est requis.",
    },
  },
  {
    id: "issuer-white-paper-admission-to-trading",
    area: "issuer_obligations",
    title: "Livre blanc requis pour l'admission à la négociation",
    articleRef: "Art. 5 (approximatif)",
    when: {
      all: [
        {
          any: [
            { field: "role.isIssuer", op: "eq", value: true },
            {
              all: [
                { field: "role.isOfferorOrAdmissionApplicant", op: "eq", value: true },
                {
                  any: [
                    { field: "token.isAdmittedToTradingPlatform", op: "eq", value: true },
                    { field: "token.admissionRequestSubmitted", op: "eq", value: true },
                  ],
                },
              ],
            },
          ],
        },
        { field: "derived.isOtherCryptoAsset", op: "eq", value: true },
        {
          any: [
            { field: "token.isAdmittedToTradingPlatform", op: "eq", value: true },
            { field: "token.admissionRequestSubmitted", op: "eq", value: true },
            { field: "token.admissionIntentionAnnounced", op: "eq", value: true },
          ],
        },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Admission à la négociation annoncée, demandée ou obtenue : livre blanc requis, quelle que soit la valeur de l'offre",
      obligations: [
        "Être une personne morale",
        "Rédiger, notifier et publier un livre blanc sur le crypto-actif",
        "Rédiger et publier les éventuelles communications commerciales",
        "Respecter les obligations de l'art. 14",
      ],
      explanation:
        "Pour demander l'admission à la négociation d'un crypto-actif autre qu'un ART ou un EMT, l'art. 5§1 exige notamment un livre blanc, même pour une offre gratuite ou inférieure à 1 000 000 € : les exclusions des §2 et §3 de l'art. 4 ne jouent plus dans ce cas (art. 4§4). Le livre blanc doit être rédigé, notifié et publié avant de présenter la demande d'admission (art. 5§1 b à d). Exceptions possibles : accord écrit confiant ces obligations à l'exploitant de la plate-forme (art. 5§3), ou crypto-actif déjà admis ailleurs dans l'Union avec un livre blanc à jour (art. 5§4).",
    },
  },
  {
    id: "issuer-small-offer-exemption",
    area: "issuer_obligations",
    title: "Dispense de livre blanc : petite offre",
    articleRef: "Art. 4§2 (approximatif)",
    when: {
      all: [
        { field: "role.isIssuer", op: "eq", value: true },
        { field: "derived.isOtherCryptoAsset", op: "eq", value: true },
        { field: "token.isOfferedToPublic", op: "eq", value: true },
        { field: "token.offerValueEUR12m", op: "lt", value: 1_000_000 },
        { field: "token.isFreeOfCharge", op: "eq", value: false },
        { field: "token.isAdmittedToTradingPlatform", op: "eq", value: false },
        { field: "token.admissionRequestSubmitted", op: "eq", value: false },
        { field: "token.admissionIntentionAnnounced", op: "eq", value: false },
      ],
    },
    result: {
      verdict: "warning",
      label: "Dispensé de livre blanc formel (petite offre)",
      obligations: [
        "Pas de livre blanc ni de notification obligatoires en dessous de 1 000 000 € sur 12 mois",
        "Les obligations de l'art. 14 restent applicables",
      ],
      explanation:
        "La valeur cumulée de l'offre sur 12 mois glissants reste sous le seuil de dispense de l'art. 4§2. Vérifier le calcul du cumul (plusieurs offres successives se totalisent) avant de s'appuyer sur cette dispense.",
    },
  },
  {
    id: "issuer-free-of-charge-exemption",
    area: "issuer_obligations",
    title: "Offre gratuite : titre II non applicable",
    articleRef: "Art. 4§3 a) (approximatif)",
    when: {
      all: [
        { field: "role.isIssuer", op: "eq", value: true },
        { field: "derived.isOtherCryptoAsset", op: "eq", value: true },
        { field: "token.isFreeOfCharge", op: "eq", value: true },
        { field: "token.isAdmittedToTradingPlatform", op: "eq", value: false },
        { field: "token.admissionRequestSubmitted", op: "eq", value: false },
        { field: "token.admissionIntentionAnnounced", op: "eq", value: false },
      ],
    },
    result: {
      verdict: "not_applicable",
      label: "Crypto-actif offert gratuitement : titre II non applicable",
      obligations: [
        "Aucune obligation du titre II pour cette offre (livre blanc, communications commerciales, obligations de l'art. 14)",
        "L'exclusion tombe si l'offreur annonce son intention de demander l'admission à la négociation (art. 4§4)",
      ],
      explanation:
        "Une offre réellement gratuite est exclue de tout le titre II par l'art. 4§3 a), pas seulement du livre blanc. Elle n'est pas gratuite si l'acheteur doit fournir, ou s'engager à fournir, des données personnelles à l'offreur, ou si l'offreur reçoit des détenteurs potentiels des frais, des commissions ou des avantages pécuniaires ou non pécuniaires, en échange du crypto-actif. Cette exclusion tombe si l'offreur, ou une personne agissant pour son compte, fait connaître son intention de demander l'admission à la négociation (art. 4§4).",
    },
  },
  {
    id: "issuer-authorization-art",
    area: "issuer_obligations",
    title: "Agrément ART requis",
    articleRef: "Art. 16, 21 (approximatif)",
    when: {
      all: [
        { field: "role.isIssuer", op: "eq", value: true },
        { field: "derived.isART", op: "eq", value: true },
        { field: "token.averageOutstandingValueEUR", op: "gte", value: 5_000_000 },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Agrément de l'autorité compétente requis avant l'offre",
      obligations: [
        "Obtenir l'agrément de l'autorité compétente de l'État membre d'origine",
        "Faire approuver le livre blanc dans le cadre de l'agrément",
        "Désigner un établissement de crédit ou une EME dépositaire de la réserve d'actifs",
      ],
      explanation:
        "Au-dessus de 5 000 000 € de valeur moyenne en circulation sur 12 mois, un ART ne bénéficie plus de la dispense d'agrément de l'art. 16§2 a). La seconde voie de dispense (art. 16§2 b : offre et détention réservées aux investisseurs qualifiés) reste ouverte indépendamment de ce seuil ; ce questionnaire ne la distingue pas, à vérifier au cas par cas.",
    },
  },
  {
    id: "issuer-authorization-art-exempt",
    area: "issuer_obligations",
    title: "Agrément ART potentiellement dispensé",
    articleRef: "Art. 16 (approximatif)",
    when: {
      all: [
        { field: "role.isIssuer", op: "eq", value: true },
        { field: "derived.isART", op: "eq", value: true },
        { field: "token.averageOutstandingValueEUR", op: "lt", value: 5_000_000 },
      ],
    },
    result: {
      verdict: "warning",
      label: "Dispense d'agrément ART possible, à vérifier au cas par cas",
      obligations: [
        "Un livre blanc reste requis même en cas de dispense d'agrément",
        "Vérifier laquelle des deux voies de dispense de l'art. 16§2 s'applique réellement (valeur moyenne en circulation ≤ 5 000 000 € OU offre/détention réservée aux investisseurs qualifiés) : ce questionnaire ne teste que la première",
      ],
      explanation:
        "Sous 5 000 000 € de valeur moyenne en circulation sur 12 mois (art. 16§2 a), une dispense d'agrément est envisageable. Un livre blanc reste requis. La valeur de l'offre n'entre pas dans ce calcul.",
    },
  },
  {
    id: "issuer-authorization-emt-entity-ok",
    area: "issuer_obligations",
    title: "Statut d'émetteur EMT respecté",
    articleRef: "Art. 48 (approximatif)",
    when: {
      all: [
        { field: "role.isIssuer", op: "eq", value: true },
        { field: "derived.isEMT", op: "eq", value: true },
        {
          any: [
            { field: "token.issuerIsCreditInstitution", op: "eq", value: true },
            { field: "token.issuerIsEMoneyInstitution", op: "eq", value: true },
          ],
        },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Émetteur habilité (établissement de crédit ou de monnaie électronique)",
      obligations: [
        "Livre blanc EMT approuvé par l'autorité compétente avant l'offre",
        "Droit de remboursement à tout moment, à la valeur nominale, pour les porteurs (art. 49)",
      ],
      explanation:
        "Seuls les établissements de crédit et les établissements de monnaie électronique peuvent émettre un EMT (art. 48). C'est le cas ici.",
    },
  },
  {
    id: "issuer-authorization-emt-entity-missing",
    area: "issuer_obligations",
    title: "Statut d'émetteur EMT manquant",
    articleRef: "Art. 48 (approximatif)",
    when: {
      all: [
        { field: "role.isIssuer", op: "eq", value: true },
        { field: "derived.isEMT", op: "eq", value: true },
        { field: "token.issuerIsCreditInstitution", op: "eq", value: false },
        { field: "token.issuerIsEMoneyInstitution", op: "eq", value: false },
      ],
    },
    result: {
      verdict: "warning",
      label: "Blocage : seuls les établissements de crédit ou de monnaie électronique peuvent émettre un EMT",
      obligations: [
        "Obtenir un agrément d'établissement de monnaie électronique (directive 2009/110/CE), ou",
        "Passer par un établissement déjà agréé pour émettre le jeton pour le compte de l'émetteur",
      ],
      explanation:
        "L'art. 48 MiCA réserve l'émission d'EMT aux établissements de crédit et aux établissements de monnaie électronique. En l'état des réponses, ce n'est le cas d'aucun des deux, l'émission telle que décrite n'est pas conforme.",
    },
  },
  {
    id: "issuer-reserve-of-assets",
    area: "issuer_obligations",
    title: "Réserve d'actifs",
    articleRef: "Art. 36, 58 (approximatif)",
    when: {
      all: [
        { field: "role.isIssuer", op: "eq", value: true },
        { any: [{ field: "derived.isART", op: "eq", value: true }, { field: "derived.isEMT", op: "eq", value: true }] },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Constitution et gestion d'une réserve d'actifs",
      obligations: [
        "Ségréguer la réserve des actifs propres de l'émetteur",
        "Faire garder la réserve par un dépositaire (établissement de crédit ou CASP agréé pour la conservation)",
        "Maintenir une politique de liquidité et publier un rapport périodique sur la composition de la réserve",
      ],
      explanation:
        "Les EMT et les ART doivent être adossés à une réserve d'actifs de valeur au moins égale à la valeur en circulation, gérée selon des règles strictes de ségrégation et de garde.",
    },
  },
  {
    id: "issuer-significant-token",
    area: "issuer_obligations",
    title: "Jeton potentiellement « significatif »",
    articleRef: "Art. 43, 56 (approximatif)",
    when: {
      all: [
        { field: "role.isIssuer", op: "eq", value: true },
        { any: [{ field: "derived.isART", op: "eq", value: true }, { field: "derived.isEMT", op: "eq", value: true }] },
        {
          any: [
            { field: "token.numberOfHolders", op: "gt", value: 10_000_000 },
            { field: "token.averageOutstandingValueEUR", op: "gt", value: 5_000_000_000 },
            { field: "token.numberOfTransactionsPerDay", op: "gt", value: 2_500_000 },
          ],
        },
      ],
    },
    result: {
      verdict: "warning",
      label: "Un critère chiffré de jeton « significatif » est dépassé",
      obligations: [
        "Supervision directe potentielle de l'ABE plutôt que de l'autorité nationale",
        "Exigences de fonds propres renforcées",
        "Plan de continuité d'activité et limites d'usage comme moyen d'échange à grande échelle",
      ],
      explanation:
        "Au moins un critère chiffré de l'art. 43§1 est dépassé (plus de 10 millions de détenteurs, plus de 5 milliards d'euros de valeur, ou plus de 2,5 millions de transactions par jour). L'ABE ne classe toutefois un jeton comme « significatif » que si au moins 3 des 7 critères de l'art. 43§1 sont remplis (art. 43§2 ; art. 56§1 pour les jetons de monnaie électronique). Le questionnaire ne mesure que le nombre de détenteurs, la valeur et le nombre de transactions par jour : la valeur des transactions (500 millions d'euros par jour) et les critères d à g ne sont pas posés.",
    },
  },
];
