// SHELL sample data of the Organizers screen (screen 15, session 61). There is no database yet:
// delete this file when the real data is connected.

export type OrganizerPerson = {
  id: string;
  name: string;
  username: string;
  avatarPath: string | null;
};

export const SAMPLE_CREATOR: OrganizerPerson = {
  id: "creator-1",
  name: "Jane Doe",
  username: "janedoe",
  avatarPath: null,
};

export const SAMPLE_ORGANIZERS: OrganizerPerson[] = [
  { id: "person-marco", name: "Marco Kim", username: "marcokim", avatarPath: null },
  { id: "person-sophia", name: "Sophia Lee", username: "sophialee", avatarPath: null },
  { id: "person-diego", name: "Diego Perez", username: "diegoperez", avatarPath: null },
];

// Frame with one very long name that wraps.
export const SAMPLE_LONG_NAME_ORGANIZERS: OrganizerPerson[] = [
  {
    id: "person-alexandria",
    name: "Alexandria Katherine Montserrat Villanueva Santos",
    username: "alexandriavs",
    avatarPath: null,
  },
  ...SAMPLE_ORGANIZERS.slice(0, 2),
];

// The creator's friends (Marco is already an organizer) and other people found by search.
export const SAMPLE_FRIENDS: OrganizerPerson[] = [
  { id: "person-marco", name: "Marco Kim", username: "marcokim", avatarPath: null },
  { id: "person-jun", name: "Jun Park", username: "junpark", avatarPath: null },
  { id: "person-ana", name: "Ana Cruz", username: "anacruz", avatarPath: null },
];

export const SAMPLE_EVERYONE: OrganizerPerson[] = [
  { id: "person-tina", name: "Tina Lopez", username: "tinalopez", avatarPath: null },
  { id: "person-carlos", name: "Carlos Kim", username: "carloskim", avatarPath: null },
  { id: "person-rina", name: "Rina Park", username: "rinapark", avatarPath: null },
];
