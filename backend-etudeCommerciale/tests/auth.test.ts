import request from "supertest";
import jwt from "jsonwebtoken";
import User from "../src/models/User";
import { app, startDatabase, stopDatabase, clearDatabase, registerUser } from "./helpers";

beforeAll(startDatabase);
afterAll(stopDatabase);
afterEach(clearDatabase);

describe("Inscription", () => {
  it("crée le compte et renvoie { data: { user, token } } sans jamais exposer le mot de passe", async () => {
    const { res, payload } = await registerUser();

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.data.token).toBe("string");
    expect(res.body.data.user).toMatchObject({
      email: payload.email,
      firstName: "Awa",
      userType: "entrepreneur",
    });
    expect(typeof res.body.data.user.id).toBe("string");
    expect(res.body.data.user).not.toHaveProperty("password");
    expect(res.body.data.user).not.toHaveProperty("_id");

    const stored = await User.findOne({ email: payload.email }).select("+password");
    expect(stored?.password).not.toBe(payload.password); // haché
  });

  it("refuse un mot de passe de moins de 8 caractères", async () => {
    const { res } = await registerUser({ password: "court12" });
    expect(res.status).toBe(400);
  });

  it("refuse un email déjà utilisé avec un 409", async () => {
    await registerUser({ email: "doublon@exemple.ci" });
    const { res } = await registerUser({ email: "doublon@exemple.ci" });
    expect(res.status).toBe(409);
  });

  it("accepte les extensions de domaine longues (.info, .africa)", async () => {
    const { res } = await registerUser({ email: "contact@startup.africa" });
    expect(res.status).toBe(201);
  });

  it("conserve les points d'une adresse Gmail", async () => {
    const { res } = await registerUser({ email: "Jean.Kouassi@Gmail.com" });
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe("jean.kouassi@gmail.com");
  });

  it("ignore toute tentative d'injecter un abonnement à l'inscription", async () => {
    const { res, payload } = await registerUser({
      // @ts-expect-error champ volontairement non autorisé
      subscription: { plan: "premium", studiesLimit: -1 },
    });
    expect(res.status).toBe(201);
    const stored = await User.findOne({ email: payload.email });
    expect(stored?.subscription.plan).toBe("free");
  });
});

describe("Connexion", () => {
  it("connecte avec les bons identifiants et renvoie le même format que l'inscription", async () => {
    const { payload } = await registerUser();
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: payload.email, password: payload.password });

    expect(res.status).toBe(200);
    expect(typeof res.body.data.token).toBe("string");
    expect(res.body.data.user.email).toBe(payload.email);
    expect(res.body.data.user).not.toHaveProperty("password");
  });

  it("renvoie le même message pour un mauvais mot de passe et un compte inexistant", async () => {
    const { payload } = await registerUser();
    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: payload.email, password: "MauvaisMotDePasse" });
    const unknownUser = await request(app)
      .post("/api/auth/login")
      .send({ email: "inconnu@exemple.ci", password: "MauvaisMotDePasse" });

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(wrongPassword.body.message).toBe(unknownUser.body.message);
  });
});

describe("Session (/api/auth/me)", () => {
  it("renvoie l'utilisateur courant dans data.user", async () => {
    const { token, payload } = await registerUser();
    const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(payload.email);
  });

  it("refuse une requête sans jeton", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("refuse un jeton signé avec un autre secret", async () => {
    const { res: registered } = await registerUser();
    const forged = jwt.sign({ userId: registered.body.data.user.id }, "un-autre-secret-quelconque-0123456789");
    const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });

  it("refuse le jeton d'un compte désactivé", async () => {
    const { token, payload } = await registerUser();
    await User.updateOne({ email: payload.email }, { $set: { isActive: false } });
    const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(401);
  });
});
