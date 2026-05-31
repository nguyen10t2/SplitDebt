import { Google, generateState, generateCodeVerifier } from "arctic";
import { get_env } from "../helpers";

export const getGoogleRedirectURI = () =>
  get_env("GOOGLE_REDIRECT_URI", "http://localhost:5173/api/users/auth/google/callback");

export const getGoogleOAuth = () =>
  new Google(
    get_env("GOOGLE_CLIENT_ID", ""),
    get_env("GOOGLE_CLIENT_SECRET", ""),
    getGoogleRedirectURI(),
  );

export { generateState, generateCodeVerifier };
