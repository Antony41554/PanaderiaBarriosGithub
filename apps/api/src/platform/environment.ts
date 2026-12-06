/** Fail closed in public deployments. Messages contain variable names, never their values. */
export function validateEnvironment(env: NodeJS.ProcessEnv) {
  if (env.NODE_ENV !== "production") return;
  const invalid: string[] = [];
  const origin = (value: string | undefined) => {
    try {
      const u = new URL(value ?? "");
      return (
        u.protocol === "https:" &&
        !!u.hostname &&
        !["localhost", "127.0.0.1", "10.0.2.2"].includes(u.hostname) &&
        !/\.(invalid|test|example)$/.test(u.hostname) &&
        !u.username &&
        !u.password &&
        !u.search &&
        !u.hash &&
        u.pathname === "/"
      );
    } catch {
      return false;
    }
  };
  if (!origin(env.APP_ORIGIN)) invalid.push("APP_ORIGIN");
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) invalid.push("SESSION_SECRET");
  try {
    const u = new URL(env.DATABASE_URL ?? "");
    if (!["postgres:", "postgresql:"].includes(u.protocol) || !u.hostname)
      invalid.push("DATABASE_URL");
  } catch {
    invalid.push("DATABASE_URL");
  }
  if (!/^\d+-[\w-]+\.apps\.googleusercontent\.com$/.test(env.GOOGLE_CLIENT_ID ?? ""))
    invalid.push("GOOGLE_CLIENT_ID");
  try {
    if (new URL(env.AWS_ENDPOINT_URL_S3 ?? "").protocol !== "https:")
      invalid.push("AWS_ENDPOINT_URL_S3");
  } catch {
    invalid.push("AWS_ENDPOINT_URL_S3");
  }
  for (const key of ["AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY"])
    if (!env[key]) invalid.push(key);
  if (invalid.length) throw new Error("ENV_CONFIG_INVALID: " + invalid.join(", "));
}
