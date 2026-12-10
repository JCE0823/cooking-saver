import "dotenv/config";
import { createApp } from "./app.js";
import { createRecipeRepository } from "./recipe-repository.js";
import { createUserSessionRepository } from "./user-session-repository.js";
import { migrateDatabase, openDatabase, seedStarterRecipes } from "./db.js";
import { loadConfig } from "./config.js";
import { createGoogleVerifier } from "./google-verifier.js";
import { createRevisionGenerator, startRevisionWorker } from "./revision-worker.js";
import { createFeedbackClassifier, startMonthlyFeedback } from "./monthly-feedback.js";

function safeError(error) {
  return { name: error?.name, code: error?.code, stack: error?.stack };
}

let pool;
let server;
let revisionWorker;
let stopMonthlyFeedback;
let shuttingDown = false;

async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  revisionWorker?.stop();
  stopMonthlyFeedback?.();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool?.end();
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

async function start() {
  try {
    const config = loadConfig(process.env);
    pool = openDatabase(config.databaseUrl);
    await migrateDatabase(pool);
    await seedStarterRecipes(pool);
    const repository = createRecipeRepository(pool);
    const authRepository = createUserSessionRepository(pool);
    const revisionGenerator = createRevisionGenerator({
      apiKey: process.env.UMGPT_API_KEY,
      model: process.env.UMGPT_MODEL
    });
    revisionWorker = startRevisionWorker({ pool, repository, generate: revisionGenerator });
    const classifyFeedback = createFeedbackClassifier({
      apiKey: process.env.UMGPT_API_KEY,
      model: process.env.UMGPT_MODEL
    });
    stopMonthlyFeedback = startMonthlyFeedback({ pool, classify: classifyFeedback });
    const app = createApp({
      repository,
      authRepository,
      feedbackPool: pool,
      revisionWorker,
      revisionConfigured: Boolean(revisionGenerator),
      monthlyFeedbackConfigured: Boolean(classifyFeedback),
      verifier: createGoogleVerifier({ clientId: config.googleClientId }),
      ownerEmail: config.ownerEmail,
      googleClientId: config.googleClientId,
      secureCookies: config.secureCookies,
      allowedOrigins: config.allowedOrigins,
      commit: config.commit
    });

    server = app.listen(config.port, "0.0.0.0", () => {
      console.log(`LISTENING ${server.address().port}`);
    });
    server.on("error", async (error) => {
      if (shuttingDown) return;
      shuttingDown = true;
      revisionWorker?.stop();
      stopMonthlyFeedback?.();
      console.error(safeError(error));
      await pool?.end();
      process.exitCode = 1;
    });
  } catch (error) {
    revisionWorker?.stop();
    stopMonthlyFeedback?.();
    console.error(safeError(error));
    await pool?.end();
    process.exitCode = 1;
  }
}

start();
