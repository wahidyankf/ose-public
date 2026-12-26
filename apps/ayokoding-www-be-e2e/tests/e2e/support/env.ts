// The Node environment boundary for this project: the one module that reads process.env.
export function hostEnv(): Record<string, string | undefined> {
  return process.env;
}
