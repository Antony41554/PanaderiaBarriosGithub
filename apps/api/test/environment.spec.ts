import { validateEnvironment } from "../src/platform/environment";
describe("Public deployment configuration", () => {
  it("keeps a degraded local health check possible", () =>
    expect(() => validateEnvironment({ NODE_ENV: "test" })).not.toThrow());
  it("rejects missing public configuration using only variable names", () =>
    expect(() =>
      validateEnvironment({
        NODE_ENV: "production",
        SESSION_SECRET: "short",
        DATABASE_URL: "private-invalid-value",
      }),
    ).toThrow(/^ENV_CONFIG_INVALID: APP_ORIGIN, SESSION_SECRET, DATABASE_URL/));
  it("accepts a complete syntactic configuration without claiming integrations work", () =>
    expect(() =>
      validateEnvironment({
        NODE_ENV: "production",
        APP_ORIGIN: "https://panaderia-barrios.onrender.com",
        SESSION_SECRET: "x".repeat(32),
        DATABASE_URL: ["postgresql:", "", "localhost/database"].join("/"),
        GOOGLE_CLIENT_ID: "123-client.apps.googleusercontent.com",
        AWS_ENDPOINT_URL_S3: "https://storage.example.org",
        AWS_ACCESS_KEY_ID: "test-only",
        AWS_SECRET_ACCESS_KEY: "test-only",
      }),
    ).not.toThrow());
});
