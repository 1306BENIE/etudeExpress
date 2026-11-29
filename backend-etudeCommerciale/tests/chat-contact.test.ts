import request from "supertest";
import User from "../src/models/User";
import ChatMessage from "../src/models/ChatMessage";
import ContactMessage from "../src/models/ContactMessage";
import { app, startDatabase, stopDatabase, clearDatabase, registerUser } from "./helpers";

beforeAll(startDatabase);
afterAll(stopDatabase);
afterEach(clearDatabase);

describe("Chat IA", () => {
  it("refuse les utilisateurs non authentifiés", async () => {
    const res = await request(app).post("/api/chat/message").send({ message: "Bonjour" });
    expect(res.status).toBe(401);
  });

  it("sans clé OpenAI : 503 explicite, aucune fausse réponse enregistrée", async () => {
    const { token } = await registerUser();
    const res = await request(app)
      .post("/api/chat/message")
      .set("Authorization", `Bearer ${token}`)
      .send({ message: "Quel prix pour mon attiéké ?" });

    expect(res.status).toBe(503);
    expect(await ChatMessage.countDocuments()).toBe(0);
  });

  it("refuse de rattacher un message à l'étude d'un autre utilisateur", async () => {
    const { token } = await registerUser();
    const res = await request(app)
      .post("/api/chat/message")
      .set("Authorization", `Bearer ${token}`)
      .send({ message: "Bonjour", studyId: "64b7f0c2a1b2c3d4e5f60718" });
    expect(res.status).toBe(404);
  });

  it("cloisonne l'historique : connaître l'identifiant de session d'autrui ne donne accès à rien", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    const aliceDoc = await User.findOne({ email: alice.payload.email });
    const sessionId = "session-partagee-123";

    await ChatMessage.create({ userId: aliceDoc?._id, sessionId, type: "user", content: "Mon projet secret" });

    const bobHistory = await request(app)
      .get("/api/chat/history")
      .set("Authorization", `Bearer ${bob.token}`)
      .set("x-session-id", sessionId);
    expect(bobHistory.status).toBe(200);
    expect(bobHistory.body.data.messages).toHaveLength(0);

    const bobDelete = await request(app)
      .delete("/api/chat/history")
      .set("Authorization", `Bearer ${bob.token}`)
      .set("x-session-id", sessionId);
    expect(bobDelete.body.data.deletedCount).toBe(0);
    expect(await ChatMessage.countDocuments()).toBe(1);

    const aliceHistory = await request(app)
      .get("/api/chat/history")
      .set("Authorization", `Bearer ${alice.token}`)
      .set("x-session-id", sessionId);
    expect(aliceHistory.body.data.messages).toHaveLength(1);
  });
});

describe("Formulaire de contact", () => {
  const valid = {
    firstName: "Koffi",
    lastName: "Yao",
    email: "koffi.yao@exemple.ci",
    company: "Yao & Fils",
    subject: "demo",
    message: "Bonjour, je souhaite une démonstration pour notre incubateur.",
  };

  it("enregistre réellement le message en base", async () => {
    const res = await request(app).post("/api/contact").send(valid);
    expect(res.status).toBe(201);

    const stored = await ContactMessage.findById(res.body.data.id);
    expect(stored).toMatchObject({ email: valid.email, subject: "demo", status: "nouveau" });
  });

  it("accepte un message sans entreprise", async () => {
    const res = await request(app).post("/api/contact").send({ ...valid, company: "" });
    expect(res.status).toBe(201);
  });

  it.each([
    ["un sujet inconnu", { subject: "spam" }],
    ["un email invalide", { email: "pas-un-email" }],
    ["un message trop court", { message: "Salut" }],
    ["un prénom manquant", { firstName: "" }],
  ])("refuse %s", async (_label, override) => {
    const res = await request(app).post("/api/contact").send({ ...valid, ...override });
    expect(res.status).toBe(400);
    expect(await ContactMessage.countDocuments()).toBe(0);
  });
});
