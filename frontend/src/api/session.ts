/** How the API client gets the signed-in person's token, and who it tells when the backend refuses it. */

let readToken: () => Promise<string | null> = async () => null;
let refused: () => void = () => {};

export function connectSession(token: () => Promise<string | null>, onRefused: () => void): void {
  readToken = token;
  refused = onRefused;
}

export const currentToken = () => readToken();
export const sessionRefused = () => refused();
