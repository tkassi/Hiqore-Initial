declare module "argon2" {
  const argon2: {
    hash(
      password: string | Buffer,
      options?: { type?: number },
    ): Promise<string>;
    verify(hash: string, password: string | Buffer): Promise<boolean>;
    argon2id: number;
  };
  export default argon2;
}
