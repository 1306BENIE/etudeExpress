import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { connectDatabase, disconnectDatabase } from "../src/config/database";
import { createApp } from "../src/app";

export const app = createApp();

let mongo: MongoMemoryServer | null = null;

export const startDatabase = async (): Promise<void> => {
  mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri());
};

export const stopDatabase = async (): Promise<void> => {
  await disconnectDatabase();
  await mongo?.stop();
};

export const clearDatabase = async (): Promise<void> => {
  const collections = await mongoose.connection.db?.collections();
  await Promise.all((collections ?? []).map((collection) => collection.deleteMany({})));
};

let counter = 0;

export const registerUser = async (overrides: Record<string, string> = {}) => {
  counter += 1;
  const payload = {
    firstName: "Awa",
    lastName: "Koné",
    email: `awa.kone.${counter}@exemple.ci`,
    password: "MotDePasse!2026",
    userType: "entrepreneur",
    ...overrides,
  };
  const res = await request(app).post("/api/auth/register").send(payload);
  return { res, payload, token: res.body?.data?.token as string };
};
