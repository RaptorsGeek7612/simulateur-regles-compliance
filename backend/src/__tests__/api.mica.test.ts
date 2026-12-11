import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { micaRouter } from "../api/mica.js";
import { EMPTY_QUESTIONNAIRE, type QuestionnaireAnswers } from "../engine/questionnaire.js";
import { startTestServer, type TestServer } from "./testServer.js";

let server: TestServer;

beforeAll(async () => {
  server = await startTestServer("/api/mica", micaRouter);
});

afterAll(() => server.close());

describe("GET /api/mica/questionnaire-template", () => {
  it("returns the empty questionnaire shape", async () => {
    const res = await fetch(`${server.baseUrl}/api/mica/questionnaire-template`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(EMPTY_QUESTIONNAIRE);
  });
});

describe("GET /api/mica/module-map", () => {
  it("returns a non-empty array of module/rule links", async () => {
    const res = await fetch(`${server.baseUrl}/api/mica/module-map`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
    expect(body[0]).toHaveProperty("moduleName");
  });
});

describe("POST /api/mica/evaluate", () => {
  it("evaluates a valid questionnaire and returns rule results", async () => {
    const answers: QuestionnaireAnswers = {
      ...EMPTY_QUESTIONNAIRE,
      role: { isIssuer: true, isCASP: false, isOfferorOrAdmissionApplicant: false },
      token: { ...EMPTY_QUESTIONNAIRE.token, referencesSingleFiatCurrency: true },
    };

    const res = await fetch(`${server.baseUrl}/api/mica/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(answers),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    const ruleIds = body.results.map((r: { ruleId: string }) => r.ruleId);
    expect(ruleIds).toContain("classification-emt");
  });

  it("rejects a malformed questionnaire with a 400 and field errors", async () => {
    const res = await fetch(`${server.baseUrl}/api/mica/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: { isIssuer: true } }),
    });

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBeDefined();
  });

  it("rejects a body with the wrong types", async () => {
    const res = await fetch(`${server.baseUrl}/api/mica/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...EMPTY_QUESTIONNAIRE, token: { ...EMPTY_QUESTIONNAIRE.token, offerValueEUR12m: "lots" } }),
    });

    expect(res.status).toBe(400);
  });

  // N13
  it("N13: passes a submitted admission request through to the rules", async () => {
    const res = await fetch(`${server.baseUrl}/api/mica/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...EMPTY_QUESTIONNAIRE,
        token: { ...EMPTY_QUESTIONNAIRE.token, admissionRequestSubmitted: true },
      }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    const ruleIds = body.results.map((r: { ruleId: string }) => r.ruleId);
    expect(ruleIds).toContain("market-abuse-scope");
  });

  // N14 (garde-fou de compatibilité)
  it("N14: accepts a body without the two admission fields", async () => {
    const token: Partial<QuestionnaireAnswers["token"]> = { ...EMPTY_QUESTIONNAIRE.token };
    delete token.admissionRequestSubmitted;
    delete token.admissionIntentionAnnounced;

    const res = await fetch(`${server.baseUrl}/api/mica/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...EMPTY_QUESTIONNAIRE, token }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    const ruleIds = body.results.map((r: { ruleId: string }) => r.ruleId);
    expect(ruleIds).toContain("market-abuse-not-applicable");
  });

  // Q6 (garde-fou de compatibilité)
  it("Q6: accepts a body without role.isOfferorOrAdmissionApplicant", async () => {
    const role: Partial<QuestionnaireAnswers["role"]> = { ...EMPTY_QUESTIONNAIRE.role };
    delete role.isOfferorOrAdmissionApplicant;

    const res = await fetch(`${server.baseUrl}/api/mica/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...EMPTY_QUESTIONNAIRE,
        role,
        token: { ...EMPTY_QUESTIONNAIRE.token, isAdmittedToTradingPlatform: true },
      }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    const ruleIds = body.results.map((r: { ruleId: string }) => r.ruleId);
    expect(ruleIds).not.toContain("market-abuse-issuer-disclosure");
  });

  // Q7
  it("Q7: passes role.isOfferorOrAdmissionApplicant through to the rules", async () => {
    const res = await fetch(`${server.baseUrl}/api/mica/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...EMPTY_QUESTIONNAIRE,
        role: { ...EMPTY_QUESTIONNAIRE.role, isOfferorOrAdmissionApplicant: true },
        token: { ...EMPTY_QUESTIONNAIRE.token, isAdmittedToTradingPlatform: true },
      }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    const ruleIds = body.results.map((r: { ruleId: string }) => r.ruleId);
    expect(ruleIds).toContain("market-abuse-issuer-disclosure");
  });

  // A1 à A7 : valeurs non booléennes / invalides refusées, sans conversion silencieuse.
  // Chaque test n'introduit qu'UNE valeur fautive et vérifie que l'erreur vient du bloc visé.
  async function postWithFault(block: "role" | "token" | "casp", field: string, value: unknown) {
    const res = await fetch(`${server.baseUrl}/api/mica/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...EMPTY_QUESTIONNAIRE,
        [block]: { ...EMPTY_QUESTIONNAIRE[block], [field]: value },
      }),
    });
    return { res, body: await res.json() };
  }

  it("A1: rejects role.isIssuer given as a string", async () => {
    const { res, body } = await postWithFault("role", "isIssuer", "true");

    expect(res.status).toBe(400);
    expect(Object.keys(body.error.fieldErrors)).toEqual(["role"]);
  });

  it("A2: rejects token.isFreeOfCharge given as a number", async () => {
    const { res, body } = await postWithFault("token", "isFreeOfCharge", 1);

    expect(res.status).toBe(400);
    expect(Object.keys(body.error.fieldErrors)).toEqual(["token"]);
  });

  it("A3: rejects casp.providesCustody given as null", async () => {
    const { res, body } = await postWithFault("casp", "providesCustody", null);

    expect(res.status).toBe(400);
    expect(Object.keys(body.error.fieldErrors)).toEqual(["casp"]);
  });

  it("A4: rejects token.admissionRequestSubmitted given as a string (default only applies when absent)", async () => {
    const { res, body } = await postWithFault("token", "admissionRequestSubmitted", "true");

    expect(res.status).toBe(400);
    expect(Object.keys(body.error.fieldErrors)).toEqual(["token"]);
  });

  it("A5: rejects role.isOfferorOrAdmissionApplicant given as null", async () => {
    const { res, body } = await postWithFault("role", "isOfferorOrAdmissionApplicant", null);

    expect(res.status).toBe(400);
    expect(Object.keys(body.error.fieldErrors)).toEqual(["role"]);
  });

  it("A6: rejects a negative token.offerValueEUR12m", async () => {
    const { res, body } = await postWithFault("token", "offerValueEUR12m", -1);

    expect(res.status).toBe(400);
    expect(Object.keys(body.error.fieldErrors)).toEqual(["token"]);
  });

  it("A7: rejects token.offerValueEUR12m given as a numeric string", async () => {
    const { res, body } = await postWithFault("token", "offerValueEUR12m", "1000");

    expect(res.status).toBe(400);
    expect(Object.keys(body.error.fieldErrors)).toEqual(["token"]);
  });
});
