export function MarketAbuseStep({
  tokenAdmitted,
  admissionRequested,
}: {
  tokenAdmitted: boolean;
  admissionRequested: boolean;
}) {
  return (
    <div className="wizard-step">
      <h2>Abus de marché</h2>
      <p className="wizard-step__intro">
        Le Titre VI (abus de marché) s'applique aux crypto-actifs admis à la négociation, ou pour lesquels une demande
        d'admission a été présentée (art. 86§1).
      </p>
      <p>
        {tokenAdmitted
          ? "Réponse donnée à l'étape Token : le jeton est admis à la négociation sur une plateforme."
          : admissionRequested
            ? "Réponse donnée à l'étape Token : une demande d'admission à la négociation a été présentée."
            : "Réponse donnée à l'étape Token : le jeton n'est ni admis à la négociation, ni objet d'une demande d'admission."}
      </p>
      <p>Pour modifier cette réponse, revenez à l'étape Token.</p>
    </div>
  );
}
