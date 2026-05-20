import { Google, generateState, generateCodeVerifier } from "arctic";
import { get_env } from "../helpers";

const clientId = get_env("GOOGLE_CLIENT_ID", "");
const clientSecret = get_env("GOOGLE_CLIENT_SECRET", "");
const redirectURI = get_env("GOOGLE_REDIRECT_URI", "http://localhost:3000/api/users/auth/google/callback");

export const googleOAuth = new Google(clientId, clientSecret, redirectURI);

export { generateState, generateCodeVerifier };
