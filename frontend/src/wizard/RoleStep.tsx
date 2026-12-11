import type { QuestionnaireAnswers } from "../types/mica";
import { BooleanField } from "./WizardField";

export function RoleStep({
  value,
  onChange,
}: {
  value: QuestionnaireAnswers["role"];
  onChange: (value: QuestionnaireAnswers["role"]) => void;
}) {
  return (
    <div className="wizard-step">
      <h2>Votre rôle</h2>
      <p className="wizard-step__intro">
        Ces réponses déterminent quelles familles de règles MiCA sont pertinentes pour vous (obligations d'émetteur,
        agrément de prestataire de services sur crypto-actifs, ou les deux).
      </p>
      <div className="field-grid">
        <BooleanField
          meta={{ label: "Vous émettez ou offrez au public un crypto-actif" }}
          value={value.isIssuer}
          onChange={(v) => onChange({ ...value, isIssuer: v })}
        />
        <BooleanField
          meta={{
            label: "Vous fournissez des services sur crypto-actifs (CASP)",
            help: "Custody, échange, exécution d'ordres, conseil, gestion de portefeuille, plateforme de négociation…",
          }}
          value={value.isCASP}
          onChange={(v) => onChange({ ...value, isCASP: v })}
        />
        <BooleanField
          meta={{
            label:
              "Vous demandez l'admission à la négociation d'un crypto-actif que vous n'émettez pas et n'offrez pas au public",
            help: "Sert aux art. 5, 14 et 88 : la personne qui demande l'admission à la négociation doit notamment rédiger, notifier et publier un livre blanc (art. 5), respecter les obligations de conduite de l'art. 14 et rendre publiques les informations privilégiées qui la concernent directement (art. 88). Si vous émettez ou offrez le crypto-actif, la première case suffit.",
          }}
          value={value.isOfferorOrAdmissionApplicant}
          onChange={(v) => onChange({ ...value, isOfferorOrAdmissionApplicant: v })}
        />
      </div>
    </div>
  );
}
