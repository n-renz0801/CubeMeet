export type Push = {
  // This phone gets them.
  on: boolean;
  // Android does not let them through; only its own settings can change that.
  blocked: boolean;
};
export const NO_PUSH: Push = { on: false, blocked: false };

export type PushProblem = "failed";
