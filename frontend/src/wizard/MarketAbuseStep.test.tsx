import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MarketAbuseStep } from "./MarketAbuseStep";

const R_OUI = "Réponse donnée à l'étape Token : le jeton est admis à la négociation sur une plateforme.";
const R_NON = "Réponse donnée à l'étape Token : le jeton n'est pas admis à la négociation sur une plateforme.";
const R_MODIF = "Pour modifier cette réponse, revenez à l'étape Token.";

describe("MarketAbuseStep", () => {
  it("MA1: recalls an admitted token without any checkbox", () => {
    render(<MarketAbuseStep tokenAdmitted={true} />);

    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByText(R_OUI)).toBeInTheDocument();
    expect(screen.getByText(R_MODIF)).toBeInTheDocument();
    expect(screen.queryByText(R_NON)).toBeNull();
  });

  it("MA2: recalls a non-admitted token without any checkbox", () => {
    render(<MarketAbuseStep tokenAdmitted={false} />);

    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByText(R_NON)).toBeInTheDocument();
    expect(screen.getByText(R_MODIF)).toBeInTheDocument();
    expect(screen.queryByText(R_OUI)).toBeNull();
  });
});
