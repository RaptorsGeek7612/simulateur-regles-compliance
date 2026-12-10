import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ModuleLinksForRule, RuleLinksForModule } from "./ObligationLinks";
import type { ModuleObligationLink } from "../types/mica";

const moduleMap: ModuleObligationLink[] = [
  {
    moduleName: "MaxHolderCountModule",
    ruleIds: ["issuer-small-offer-exemption"],
    note: "Plafonne le nombre de porteurs on-chain.",
  },
  {
    moduleName: "ClaimRequiredModule",
    ruleIds: ["casp-general-conduct"],
    note: "Exige une créance ONCHAINID valide avant transfert.",
  },
  {
    moduleName: "MinimumTicketModule",
    ruleIds: [],
    note: "Impose un montant minimal par souscription.",
  },
];

describe("ModuleLinksForRule", () => {
  it("renders every module linked to the given rule", () => {
    render(<ModuleLinksForRule ruleId="issuer-small-offer-exemption" moduleMap={moduleMap} />);
    expect(screen.getByText("MaxHolderCountModule")).toBeInTheDocument();
    expect(screen.getByText("Plafonne le nombre de porteurs on-chain.")).toBeInTheDocument();
    expect(screen.queryByText("ClaimRequiredModule")).not.toBeInTheDocument();
    expect(screen.queryByText("MinimumTicketModule")).not.toBeInTheDocument();
  });

  it("renders nothing when no module translates the rule", () => {
    const { container } = render(<ModuleLinksForRule ruleId="classification-emt" moduleMap={moduleMap} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("RuleLinksForModule", () => {
  it("renders the note for a known module", () => {
    render(<RuleLinksForModule moduleName="ClaimRequiredModule" moduleMap={moduleMap} />);
    expect(screen.getByText(/Exige une créance ONCHAINID valide avant transfert\./)).toBeInTheDocument();
  });

  it("labels a module without any MiCA rule as having no direct obligation", () => {
    render(<RuleLinksForModule moduleName="MinimumTicketModule" moduleMap={moduleMap} />);
    expect(screen.getByText("Pas d'obligation MiCA directe :")).toBeInTheDocument();
    expect(screen.queryByText("Obligation MiCA traduite :")).toBeNull();
  });

  it("keeps the translated-obligation label for a module linked to a rule", () => {
    render(<RuleLinksForModule moduleName="ClaimRequiredModule" moduleMap={moduleMap} />);
    expect(screen.getByText("Obligation MiCA traduite :")).toBeInTheDocument();
    expect(screen.queryByText("Pas d'obligation MiCA directe :")).toBeNull();
  });

  it("renders nothing for an unknown module", () => {
    const { container } = render(<RuleLinksForModule moduleName="SomeUnknownModule" moduleMap={moduleMap} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("separates the translated-obligation label from the note with a single space", () => {
    const { container } = render(<RuleLinksForModule moduleName="ClaimRequiredModule" moduleMap={moduleMap} />);
    expect(container.textContent).toBe("Obligation MiCA traduite : Exige une créance ONCHAINID valide avant transfert.");
  });

  it("separates the no-obligation label from the note with a single space", () => {
    const { container } = render(<RuleLinksForModule moduleName="MinimumTicketModule" moduleMap={moduleMap} />);
    expect(container.textContent).toBe("Pas d'obligation MiCA directe : Impose un montant minimal par souscription.");
  });
});
