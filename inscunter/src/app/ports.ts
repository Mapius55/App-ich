// Was die App von der Aussenwelt braucht. Die Umsetzung liegt in `infra/`;
// so hängt `app/` nicht vom Browser-Speicher ab und lässt sich ohne ihn testen.

export interface Persistence {
  /** false, wenn nur im Arbeitsspeicher gespeichert wird */
  readonly durable: boolean;
  load<T>(key: string): Promise<T | undefined>;
  save<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  putBlob(id: string, blob: Blob): Promise<void>;
  getBlob(id: string): Promise<Blob | undefined>;
  deleteBlob(id: string): Promise<void>;
  clear(): Promise<void>;
}

/** Was von einem Passwort gespeichert wird: nie das Passwort selbst. */
export interface PasswordRecord {
  algo: string;
  salt: string;
  hash: string;
  rounds: number;
}

export interface PasswordHasher {
  make(password: string): Promise<PasswordRecord>;
  check(password: string, record: PasswordRecord): Promise<boolean>;
}
