/**
 * Adds cookies to a response and keeps the ones it already has. Setting one
 * through `response.cookies` instead drops any that Neon Auth added.
 */
export const addCookies = (response: Response, cookies: string[]) => {
  for (const cookie of cookies) {
    response.headers.append("Set-Cookie", cookie);
  }
};
