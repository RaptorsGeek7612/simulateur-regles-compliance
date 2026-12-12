import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MicaWizard } from "./MicaWizard";
import { DEFAULT_QUESTIONNAIRE, type RuleResult } from "../types/mica";

const { mockGetQuestionnaireTemplate, mockGetModuleMap, mockEvaluateQuestionnaire } = vi.hoisted(() => ({
  mockGetQuestionnaireTemplate: vi.fn(),
  mockGetModuleMap: vi.fn(),
  mockEvaluateQuestionnaire: vi.fn(),
}));

vi.mock("../api/mica", () => ({
  getQuestionnaireTemplate: mockGetQuestionnaireTemplate,
  getModuleMap: mockGetModuleMap,
  evaluateQuestionnaire: mockEvaluateQuestionnaire,
}));

const sampleResult: RuleResult = {
  ruleId: "classification-emt",
  area: "classification",
  title: "Jeton de monnaie électronique (EMT)",
  articleRef: "Art. 3§1(7)",
  verdict: "applicable",
  label: "Classé jeton de monnaie électronique (EMT)",
  obligations: ["Régime du Titre IV"],
  explanation: "Le jeton vise à maintenir une valeur stable.",
};

async function goToResultsStep(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: "Suivant" })); // rôle -> token
  await user.click(screen.getByRole("button", { name: "Suivant" })); // token -> casp
  await user.click(screen.getByRole("button", { name: "Suivant" })); // casp -> abus de marché
  await user.click(screen.getByRole("button", { name: "Évaluer" }));
}

describe("MicaWizard", () => {
  beforeEach(() => {
    mockGetQuestionnaireTemplate.mockResolvedValue(DEFAULT_QUESTIONNAIRE);
    mockGetModuleMap.mockResolvedValue([]);
    mockEvaluateQuestionnaire.mockResolvedValue({ results: [sampleResult] });
  });

  it("starts on the role step", async () => {
    render(<MicaWizard />);
    expect(await screen.findByText("Votre rôle")).toBeInTheDocument();
    expect(screen.getByText("Rôle")).toHaveClass("wizard__step--active");
  });

  it("walks through every step and shows the evaluated results", async () => {
    const user = userEvent.setup();
    render(<MicaWizard />);

    await goToResultsStep(user);

    expect(await screen.findByRole("heading", { name: "Résultat" })).toBeInTheDocument();
    expect(screen.getByText("Jeton de monnaie électronique (EMT)")).toBeInTheDocument();
    expect(mockEvaluateQuestionnaire).toHaveBeenCalledWith(DEFAULT_QUESTIONNAIRE);
  });

  it("shows an error message and stays on the same step if evaluation fails", async () => {
    const { ApiError } = await import("../api/client");
    mockEvaluateQuestionnaire.mockRejectedValueOnce(new ApiError("panne serveur", 502));
    const user = userEvent.setup();
    render(<MicaWizard />);

    await user.click(await screen.findByRole("button", { name: "Suivant" }));
    await user.click(screen.getByRole("button", { name: "Suivant" }));
    await user.click(screen.getByRole("button", { name: "Suivant" }));
    await user.click(screen.getByRole("button", { name: "Évaluer" }));

    expect(await screen.findByText("panne serveur")).toBeInTheDocument();
    expect(screen.getByText("Abus de marché", { selector: "li" })).toHaveClass("wizard__step--active");
  });

  it("resets back to the role step from the results screen", async () => {
    const user = userEvent.setup();
    render(<MicaWizard />);

    await goToResultsStep(user);
    await screen.findByRole("heading", { name: "Résultat" });

    await user.click(screen.getByRole("button", { name: "Recommencer" }));

    expect(await screen.findByText("Votre rôle")).toBeInTheDocument();
  });

  it("falls back to the built-in default questionnaire if the template fetch fails", async () => {
    mockGetQuestionnaireTemplate.mockRejectedValueOnce(new Error("offline"));
    render(<MicaWizard />);
    await waitFor(() => expect(mockGetQuestionnaireTemplate).toHaveBeenCalled());
    expect(await screen.findByText("Votre rôle")).toBeInTheDocument();
  });

  it("shows the token-step admission answer on the market abuse step and sends it", async () => {
    const user = userEvent.setup();
    render(<MicaWizard />);

    await user.click(await screen.findByRole("button", { name: "Suivant" })); // rôle -> token
    await user.click(screen.getByRole("checkbox", { name: "Admis à la négociation sur une plateforme" }));
    await user.click(screen.getByRole("button", { name: "Suivant" })); // token -> casp
    await user.click(screen.getByRole("button", { name: "Suivant" })); // casp -> abus de marché

    expect(
      screen.getByText("Réponse donnée à l'étape Token : le jeton est admis à la négociation sur une plateforme.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Évaluer" }));

    expect(mockEvaluateQuestionnaire).toHaveBeenLastCalledWith({
      ...DEFAULT_QUESTIONNAIRE,
      token: { ...DEFAULT_QUESTIONNAIRE.token, isAdmittedToTradingPlatform: true },
    });
  }, 15_000);

  it("asks the admission request and intention on the token step and sends them", async () => {
    const F1 = "Une demande d'admission à la négociation a été présentée";
    const F3 = "L'offreur a annoncé son intention de demander l'admission à la négociation";
    const user = userEvent.setup();
    render(<MicaWizard />);

    await user.click(await screen.findByRole("button", { name: "Suivant" })); // rôle -> token
    await user.click(screen.getByRole("checkbox", { name: (name) => name.startsWith(F1) }));
    await user.click(screen.getByRole("checkbox", { name: (name) => name.startsWith(F3) }));
    await user.click(screen.getByRole("button", { name: "Suivant" })); // token -> casp
    await user.click(screen.getByRole("button", { name: "Suivant" })); // casp -> abus de marché

    expect(
      screen.getByText("Réponse donnée à l'étape Token : une demande d'admission à la négociation a été présentée.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Évaluer" }));

    expect(mockEvaluateQuestionnaire).toHaveBeenLastCalledWith({
      ...DEFAULT_QUESTIONNAIRE,
      token: {
        ...DEFAULT_QUESTIONNAIRE.token,
        admissionRequestSubmitted: true,
        admissionIntentionAnnounced: true,
      },
    });
  }, 15_000);

  it("defaults the role answers with the art. 88 admission applicant flag to false", () => {
    expect(DEFAULT_QUESTIONNAIRE.role).toEqual({
      isIssuer: false,
      isCASP: false,
      isOfferorOrAdmissionApplicant: false,
    });
  });

  it("asks on the role step whether the user applies for admission without issuing or offering", async () => {
    const L1 = "Vous demandez l'admission à la négociation d'un crypto-actif que vous n'émettez pas et n'offrez pas au public";
    const H1 =
      "Sert aux art. 5, 14 et 88 : la personne qui demande l'admission à la négociation doit notamment rédiger, notifier et publier un livre blanc (art. 5), respecter les obligations de conduite de l'art. 14 et rendre publiques les informations privilégiées qui la concernent directement (art. 88). Si vous émettez ou offrez le crypto-actif, la première case suffit.";
    render(<MicaWizard />);

    expect(await screen.findByRole("checkbox", { name: (name) => name.startsWith(L1) })).toBeInTheDocument();
    expect(screen.getByText(H1)).toBeInTheDocument();
  });

  it("sends the admission applicant answer checked on the role step", async () => {
    const L1 = "Vous demandez l'admission à la négociation d'un crypto-actif que vous n'émettez pas et n'offrez pas au public";
    const user = userEvent.setup();
    render(<MicaWizard />);

    await user.click(await screen.findByRole("checkbox", { name: (name) => name.startsWith(L1) }));
    await user.click(screen.getByRole("button", { name: "Suivant" })); // rôle -> token
    await user.click(screen.getByRole("button", { name: "Suivant" })); // token -> casp
    await user.click(screen.getByRole("button", { name: "Suivant" })); // casp -> abus de marché
    await user.click(screen.getByRole("button", { name: "Évaluer" }));

    expect(mockEvaluateQuestionnaire).toHaveBeenLastCalledWith({
      ...DEFAULT_QUESTIONNAIRE,
      role: { ...DEFAULT_QUESTIONNAIRE.role, isOfferorOrAdmissionApplicant: true },
    });
  }, 15_000);
});
