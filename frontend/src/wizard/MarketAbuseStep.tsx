export function MarketAbuseStep({ tokenAdmitted }: { tokenAdmitted: boolean }) {
  return (
    <div className="wizard-step">
      <h2>Abus de marché</h2>
      <p className="wizard-step__intro">
        Le Titre VI (abus de marché) ne s'applique qu'aux crypto-actifs admis à la négociation sur une plateforme.
      </p>
      <p>
        {tokenAdmitted
          ? "Réponse donnée à l'étape Token : le jeton est admis à la négociation sur une plateforme."
          : "Réponse donnée à l'étape Token : le jeton n'est pas admis à la négociation sur une plateforme."}
      </p>
      <p>Pour modifier cette réponse, revenez à l'étape Token.</p>
    </div>
  );
}
