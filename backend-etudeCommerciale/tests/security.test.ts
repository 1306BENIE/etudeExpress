import request from "supertest";
import User from "../src/models/User";
import Study from "../src/models/Study";
import { app, startDatabase, stopDatabase, clearDatabase, registerUser } from "./helpers";

beforeAll(startDatabase);
afterAll(stopDatabase);
afterEach(clearDatabase);

const createStudyFor = (userId: unknown) =>
  Study.create({
    userId,
    request: {
      projectName: "Maquis Chez Awa",
      sector: "Restauration",
      targetMarket: "Employés du Plateau",
      location: "Abidjan",
      budget: 5_000_000,
      timeline: "6 mois",
      objectives: ["Ouvrir en janvier"],
    },
    status: "completed",
    marketData: { marketSize: 0, growthRate: 0, competitors: [], trends: [], opportunities: [], threats: [] },
    financialProjections: [],
    recommendations: [],
    riskAnalysis: [],
    executiveSummary: "Synthèse de test",
  });

describe("Abonnement", () => {
  it("ne permet plus de s'attribuer une offre payante (route supprimée)", async () => {
    const { token, payload } = await registerUser();
    const res = await request(app)
      .put("/api/users/subscription")
      .set("Authorization", `Bearer ${token}`)
      .send({ plan: "premium" });

    expect(res.status).toBe(404);
    const stored = await User.findOne({ email: payload.email });
    expect(stored?.subscription.plan).toBe("free");
  });
});

describe("Études", () => {
  it("la génération par IA répond 503 au lieu de fabriquer une étude fictive", async () => {
    const { token } = await registerUser();
    const res = await request(app)
      .post("/api/studies/generate")
      .set("Authorization", `Bearer ${token}`)
      .send({ projectName: "Test" });

    expect(res.status).toBe(503);
    expect(await Study.countDocuments()).toBe(0);
  });

  it("supprimer une étude ne rend pas de crédit (quota non contournable)", async () => {
    const { token, payload } = await registerUser();
    const user = await User.findOne({ email: payload.email });
    await User.updateOne({ _id: user?._id }, { $set: { "subscription.studiesUsed": 1 } });
    const study = await createStudyFor(user?._id);

    const res = await request(app)
      .delete(`/api/studies/${study.id as string}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    const after = await User.findById(user?._id);
    expect(after?.subscription.studiesUsed).toBe(1);
  });

  it("un utilisateur ne peut ni lire ni supprimer l'étude d'un autre", async () => {
    const owner = await registerUser();
    const intruder = await registerUser();
    const ownerDoc = await User.findOne({ email: owner.payload.email });
    const study = await createStudyFor(ownerDoc?._id);

    const read = await request(app)
      .get(`/api/studies/${study.id as string}`)
      .set("Authorization", `Bearer ${intruder.token}`);
    const del = await request(app)
      .delete(`/api/studies/${study.id as string}`)
      .set("Authorization", `Bearer ${intruder.token}`);

    expect(read.status).toBe(404);
    expect(del.status).toBe(404);
    expect(await Study.countDocuments()).toBe(1);
  });

  it("liste les études dans data.studies avec une pagination plafonnée à 50", async () => {
    const { token } = await registerUser();
    const res = await request(app)
      .get("/api/studies?limit=100000")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.studies)).toBe(true);
    expect(res.body.data.pagination.limit).toBe(50);
  });

  it("sérialise les études avec `id` (et non `_id`), comme attendu par le frontend", async () => {
    const { token, payload } = await registerUser();
    const user = await User.findOne({ email: payload.email });
    const study = await createStudyFor(user?._id);

    const list = await request(app).get("/api/studies").set("Authorization", `Bearer ${token}`);
    const one = await request(app)
      .get(`/api/studies/${study.id as string}`)
      .set("Authorization", `Bearer ${token}`);

    expect(list.body.data.studies[0].id).toBe(study.id);
    expect(list.body.data.studies[0]).not.toHaveProperty("_id");
    expect(one.body.data.study.id).toBe(study.id);
  });

  it("répond 400 (et non 500) pour un identifiant d'étude mal formé", async () => {
    const { token } = await registerUser();
    const res = await request(app)
      .get("/api/studies/pas-un-id")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(400);
  });
});

describe("Avatar", () => {
  it("refuse une URL non https", async () => {
    const { token } = await registerUser();
    const res = await request(app)
      .post("/api/users/avatar")
      .set("Authorization", `Bearer ${token}`)
      .send({ avatarUrl: "javascript:alert(1)" });
    expect(res.status).toBe(400);
  });
});

describe("CORS et robustesse HTTP", () => {
  it("autorise l'origine configurée", async () => {
    const res = await request(app).get("/health").set("Origin", "https://etude-express.vercel.app");
    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBe("https://etude-express.vercel.app");
  });

  it("refuse une origine inconnue", async () => {
    const res = await request(app).get("/health").set("Origin", "https://site-malveillant.example");
    expect(res.status).toBe(403);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("répond 400 à un JSON malformé", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{ pas du json");
    expect(res.status).toBe(400);
  });

  it("répond 404 en JSON sur une route inconnue", async () => {
    const res = await request(app).get("/api/inexistant");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
