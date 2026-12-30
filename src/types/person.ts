// A person in a list, wherever the rows come from.
export type RowPerson = {
  id: string;
  name: string;
  // Empty for a deleted account.
  username: string;
  avatarPath: string | null;
};
