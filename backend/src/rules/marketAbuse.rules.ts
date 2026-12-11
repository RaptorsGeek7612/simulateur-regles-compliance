import type { Rule } from "../engine/types.js";

/**
 * Abus de marché (Titre VI). Le titre VI s'applique aux crypto-actifs admis à la négociation ou pour lesquels une
 * demande d'admission à la négociation a été présentée (art. 86§1) : les règles lisent token.isAdmittedToTradingPlatform
 * et token.admissionRequestSubmitted. Une simple annonce d'intention (token.admissionIntentionAnnounced) ne suffit pas.
 * L'ancien champ marketAbuse.tokenAdmittedToTradingPlatform est conservé pour compatibilité mais n'entre plus dans le calcul.
 * La règle art. 88 vise l'émetteur et aussi l'offreur ou la personne qui demande l'admission (role.isOfferorOrAdmissionApplicant).
 */
export const marketAbuseRules: Rule[] = [
  {
    id: "market-abuse-not-applicable",
    area: "market_abuse",
    title: "Régime d'abus de marché non applicable",
    articleRef: "Art. 86 (approximatif)",
    when: {
      all: [
        { field: "token.isAdmittedToTradingPlatform", op: "eq", value: false },
        { field: "token.admissionRequestSubmitted", op: "eq", value: false },
      ],
    },
    result: {
      verdict: "not_applicable",
      label: "Jeton ni admis à la négociation, ni objet d'une demande d'admission : Titre VI non applicable",
      obligations: [],
      explanation:
        "Le régime d'abus de marché de MiCA (Titre VI) s'applique aux crypto-actifs admis à la négociation ou pour lesquels une demande d'admission à la négociation a été présentée (art. 86§1). Sans admission ni demande, ce volet ne s'applique pas encore ; une simple annonce d'intention ne suffit pas.",
    },
  },
  {
    id: "market-abuse-scope",
    area: "market_abuse",
    title: "Régime d'abus de marché applicable",
    articleRef: "Art. 86 (approximatif)",
    when: {
      any: [
        { field: "token.isAdmittedToTradingPlatform", op: "eq", value: true },
        { field: "token.admissionRequestSubmitted", op: "eq", value: true },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Jeton admis à la négociation ou objet d'une demande d'admission : Titre VI applicable",
      obligations: [],
      explanation:
        "Dès qu'un crypto-actif est admis à la négociation, ou qu'une demande d'admission à la négociation a été présentée (art. 86§1), les interdictions d'abus de marché du Titre VI s'appliquent à toute personne (pas seulement à l'émetteur ou au CASP).",
    },
  },
  {
    id: "market-abuse-insider-dealing",
    area: "market_abuse",
    title: "Interdiction des opérations d'initiés",
    articleRef: "Art. 89 (approximatif)",
    when: {
      any: [
        { field: "token.isAdmittedToTradingPlatform", op: "eq", value: true },
        { field: "token.admissionRequestSubmitted", op: "eq", value: true },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Interdiction d'utiliser une information privilégiée",
      obligations: [
        "Ne pas acquérir ni céder le crypto-actif en exploitant une information privilégiée",
        "Ne pas recommander ou inciter un tiers à agir sur la base de cette information",
        "Ne pas annuler ou modifier un ordre sur la base d'une information privilégiée reçue après son placement",
      ],
      explanation:
        "Toute personne disposant d'une information privilégiée sur un crypto-actif admis à la négociation, ou faisant l'objet d'une demande d'admission, est soumise à cette interdiction, qu'elle soit interne à l'émetteur ou non.",
    },
  },
  {
    id: "market-abuse-unlawful-disclosure",
    area: "market_abuse",
    title: "Interdiction de divulgation illicite",
    articleRef: "Art. 90 (approximatif)",
    when: {
      any: [
        { field: "token.isAdmittedToTradingPlatform", op: "eq", value: true },
        { field: "token.admissionRequestSubmitted", op: "eq", value: true },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Interdiction de divulguer une information privilégiée hors cadre normal",
      obligations: [
        "Ne communiquer une information privilégiée que dans le cadre normal de l'exercice d'une fonction",
        "Encadrer contractuellement (confidentialité) toute divulgation à des tiers avant publication",
      ],
      explanation:
        "La divulgation d'une information privilégiée en dehors de l'exercice normal d'un travail, d'une profession ou de fonctions est interdite, même sans opération de marché associée.",
    },
  },
  {
    id: "market-abuse-manipulation",
    area: "market_abuse",
    title: "Interdiction des manipulations de marché",
    articleRef: "Art. 91 (approximatif)",
    when: {
      any: [
        { field: "token.isAdmittedToTradingPlatform", op: "eq", value: true },
        { field: "token.admissionRequestSubmitted", op: "eq", value: true },
      ],
    },
    result: {
      verdict: "applicable",
      label: "Interdiction des manipulations de marché",
      obligations: [
        "Ne pas passer d'ordres ou effectuer des transactions donnant des indications fausses ou trompeuses",
        "Ne pas diffuser d'informations donnant des indications fausses ou trompeuses (y compris via les réseaux sociaux)",
        "Vigilance particulière sur les pratiques de type wash trading, pump-and-dump et spoofing",
      ],
      explanation:
        "Le régime de manipulation de marché de MiCA est calqué sur celui du règlement Abus de Marché (MAR) applicable aux instruments financiers classiques.",
    },
  },
  {
    id: "market-abuse-issuer-disclosure",
    area: "market_abuse",
    title: "Publication des informations privilégiées (émetteur, offreur ou demandeur d'admission)",
    articleRef: "Art. 88 (approximatif)",
    when: {
      all: [
        {
          any: [
            { field: "token.isAdmittedToTradingPlatform", op: "eq", value: true },
            { field: "token.admissionRequestSubmitted", op: "eq", value: true },
          ],
        },
        {
          any: [
            { field: "role.isIssuer", op: "eq", value: true },
            { field: "role.isOfferorOrAdmissionApplicant", op: "eq", value: true },
          ],
        },
      ],
    },
    result: {
      verdict: "applicable",
      label:
        "Obligation de rendre publiques dès que possible les informations privilégiées qui vous concernent directement",
      obligations: [
        "Rendre publiques dès que possible les informations privilégiées visées à l'art. 87 qui vous concernent directement (art. 88§1)",
        "Ne pas combiner cette publication avec la commercialisation de vos activités (art. 88§1)",
        "Afficher ces informations sur votre site internet et les y conserver au moins cinq ans (art. 88§1)",
        "Report possible, sous votre responsabilité, seulement si les trois conditions de l'art. 88§2 sont réunies ; informer ensuite l'autorité compétente et lui expliquer par écrit comment elles l'ont été, immédiatement après la publication (art. 88§3)",
      ],
      explanation:
        "L'art. 88 impose cette publication aux émetteurs, aux offreurs et aux personnes qui demandent l'admission à la négociation, pour un crypto-actif admis à la négociation ou faisant l'objet d'une demande d'admission. Elle s'ajoute aux interdictions générales du titre VI. Le report n'est possible que si une publication immédiate est susceptible de porter atteinte à vos intérêts légitimes, si le retard n'est pas susceptible d'induire le public en erreur et si vous pouvez assurer la confidentialité de l'information. Un État membre peut prévoir que l'explication écrite ne soit fournie que sur demande de l'autorité.",
    },
  },
];
