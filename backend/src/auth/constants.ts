// Set JWT_SECRET in any real deployment: whoever knows the secret can sign admin tokens.
export const jwtConstants = {
  secret: process.env.JWT_SECRET || 'jwtsecretkey',
};
