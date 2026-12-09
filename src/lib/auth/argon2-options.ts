/** OWASP baseline for argon2id: m=19 MiB, t=2, p=1. Algorithm 2 = Argon2id. Shared by app and scripts. */
export const ARGON2_OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1, algorithm: 2 } as const;
