import argon2 from "argon2";

const hashOptions = {
  memoryCost: 2 ** 16, // 64 MB
  timeCost: 3,
  type: argon2.argon2id,
};

export const hash = async (password: string): Promise<string> => argon2.hash(password, hashOptions);

export const verify = async (hash: string, password: string): Promise<boolean> =>
  argon2.verify(hash, password);
