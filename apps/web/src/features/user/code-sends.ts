const FIRST_CLIENT_ERROR_STATUS = 400;
const FIRST_SERVER_ERROR_STATUS = 500;

const NEVER_CONNECTED_CODES = new Set(["NETWORK_DNS", "NETWORK_REFUSED"]);

/**
 * Whether a failed request to Neon Auth certainly sent no code, because it was
 * rejected or never got there. A timeout or server error could have come after
 * the email went out, so those don't qualify.
 */
export const isCertainlyUnsent = ({
  code,
  status,
}: {
  code?: string;
  status: number;
}) => {
  const isRejected =
    status >= FIRST_CLIENT_ERROR_STATUS && status < FIRST_SERVER_ERROR_STATUS;

  return isRejected || (code !== undefined && NEVER_CONNECTED_CODES.has(code));
};
