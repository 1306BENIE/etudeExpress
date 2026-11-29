// Configuration dédiée aux tests : chargée avant tout import de l'application.
// Aucune valeur réelle : base en mémoire, aucune clé OpenAI (aucun appel réseau payant).
process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/remplace-par-la-base-en-memoire";
process.env.JWT_SECRET = "secret-de-test-uniquement-0123456789abcdef";
process.env.CORS_ORIGINS = "http://localhost:3000,https://etude-express.vercel.app";
process.env.OPENAI_API_KEY = "";
process.env.AUTH_RATE_LIMIT_MAX = "1000";
process.env.RATE_LIMIT_MAX_REQUESTS = "10000";
process.env.CONTACT_RATE_LIMIT_MAX = "1000";
