import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MarketAbuseStep } from "./MarketAbuseStep";

const R_INTRO =
  "Le Titre VI (abus de marché) s'applique aux crypto-actifs admis à la négociation, ou pour lesquels une demande d'admission a été présentée (art. 86§1).";
const R_OUI = "Réponse donnée à l'étape Token : le jeton est admis à la négociation sur une plateforme.";
const R_DEM = "Réponse donnée à l'étape Token : une demande d'admission à la négociation a été présentée.";
const R_NON =
  "Réponse donnée à l'étape Token : le jeton n'est ni admis à la négociation, ni objet d'une demande d'admission.";
const R_MODIF = "Pour modifier cette réponse, revenez à l'étape Token.";

describe("MarketAbuseStep", () => {
  it("MA1: recalls an admitted token without any checkbox", () => {
    render(<MarketAbuseStep tokenAdmitted={true} admissionRequested={false} />);

    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByText(R_INTRO)).toBeInTheDocument();
    expect(screen.getByText(R_OUI)).toBeInTheDocument();
    expect(screen.getByText(R_MODIF)).toBeInTheDocument();
    expect(screen.queryByText(R_DEM)).toBeNull();
    expect(screen.queryByText(R_NON)).toBeNull();
  });

  it("MA2: recalls a token neither admitted nor requested without any checkbox", () => {
    render(<MarketAbuseStep tokenAdmitted={false} admissionRequested={false} />);

    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByText(R_INTRO)).toBeInTheDocument();
    expect(screen.getByText(R_NON)).toBeInTheDocument();
    expect(screen.getByText(R_MODIF)).toBeInTheDocument();
    expect(screen.queryByText(R_OUI)).toBeNull();
    expect(screen.queryByText(R_DEM)).toBeNull();
  });

  it("MA3: recalls a submitted admission request", () => {
    render(<MarketAbuseStep tokenAdmitted={false} admissionRequested={true} />);

    expect(screen.getByText(R_DEM)).toBeInTheDocument();
    expect(screen.queryByText(R_OUI)).toBeNull();
    expect(screen.queryByText(R_NON)).toBeNull();
  });

  it("MA4: lets the admission take precedence over the request", () => {
    render(<MarketAbuseStep tokenAdmitted={true} admissionRequested={true} />);

    expect(screen.getByText(R_OUI)).toBeInTheDocument();
    expect(screen.queryByText(R_DEM)).toBeNull();
    expect(screen.queryByText(R_NON)).toBeNull();
  });
});
