// The one version of the Terms and the Privacy Policy that a person accepts at sign-up with a
// single checkbox. The sign-up call stores it on the profile as `terms_version`. Change it
// whenever EITHER text changes in a way that needs a new acceptance.
export const LEGAL_VERSION = "2026-12-31";

export type LegalSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  links?: { label: string; url: string }[];
};

export type LegalContent = {
  title: string;
  sections: LegalSection[];
};

// The app's own mailbox, the one its account emails come from.
const CONTACT_EMAIL = "cubemeet.app.official@gmail.com";

export const TERMS: LegalContent = {
  title: "Terms",
  sections: [
    {
      heading: "About CubeMeet",
      paragraphs: [
        "CubeMeet helps people organize and join cubing competitions and meetups. Features can change.",
        "By creating an account you agree to these Terms and to the Privacy Policy. If you are too young to agree to them yourself where you live, ask a parent or guardian to read them and agree for you.",
        "CubeMeet is not part of the World Cube Association. Results in CubeMeet are not official WCA results.",
      ],
    },
    {
      heading: "Your account",
      bullets: [
        "Give a real email address that you can read. We use it to verify your account and to help you get back in.",
        "Keep your password to yourself. You are responsible for what happens under your account.",
        "Your username can\u2019t be changed later. It has 3 to 20 letters, numbers or underscores.",
      ],
    },
    {
      heading: "Fair play and respect",
      paragraphs: ["When you use CubeMeet, do not:"],
      bullets: [
        "cheat, or enter results that are not true",
        "harass or threaten other people, or pretend to be someone else",
        "post anything illegal or hateful, or someone\u2019s private details without their permission",
        "attack the service, scrape it, or get around its limits",
      ],
    },
    {
      heading: "Organizing a Cubemeet",
      paragraphs: [
        "The people who create and run a Cubemeet are responsible for it: the place, the safety, the permissions it needs and the results. CubeMeet gives them the tools. It does not run or check their events.",
        "Think about what you put in the description and the address. Anyone can see them, also without an account.",
      ],
    },
    {
      heading: "Going to a Cubemeet",
      paragraphs: [
        "You decide whether to go and whom to meet. Take care, as you would with any event you find online. If you are young, tell a parent or guardian where you are going.",
      ],
    },
    {
      heading: "What you post",
      paragraphs: [
        "You keep ownership of what you post. You give CubeMeet permission to store it and show it to other people as needed to run the service.",
        "Private means hidden, not secret. Anyone who has the link to a private Cubemeet or community can open it and pass the link on.",
        "We can remove anything that breaks these Terms. If you see something that does, write to us.",
      ],
    },
    {
      heading: "Competition records",
      paragraphs: [
        "Results are part of the record of a competition. If you delete your account, your results in finished Cubemeets stay under the name \u201cDeleted User\u201d, without your username, bio or picture.",
      ],
    },
    {
      heading: "Ending your account",
      paragraphs: [
        "You can delete your account in Settings. If you own a community, or created a Cubemeet that has not finished, hand it over or delete it first. Deleting an account can\u2019t be undone.",
        "We can suspend or remove an account that breaks these Terms.",
      ],
    },
    {
      heading: "No promises",
      paragraphs: [
        "We work to keep CubeMeet running, but we cannot promise it will always be available or free of errors. To the extent the law allows, CubeMeet is provided as it is.",
      ],
    },
    {
      heading: "Changes to these Terms",
      paragraphs: [
        "We may change these Terms. When a change matters, we will tell you in the app or by email before it applies.",
      ],
    },
    {
      heading: "Contact",
      paragraphs: [`Write to ${CONTACT_EMAIL}.`],
    },
  ],
};

export const PRIVACY: LegalContent = {
  title: "Privacy Policy",
  sections: [
    {
      heading: "What this covers",
      paragraphs: [
        "This explains what information CubeMeet keeps about you, why, and who can see it.",
      ],
    },
    {
      heading: "What we keep",
      bullets: [
        "Your account: email address, username, display name, and your password in a protected form that we cannot read.",
        "Your profile: a bio and a picture, if you add them.",
        "What you take part in: the Cubemeets you create, organize or join, your events, and your times and results.",
        "Your people: friends, friend requests, communities, invitations and notifications.",
        "Which links to private Cubemeets and communities you opened, so that they stay open to you.",
        "If you turn on phone notifications: the address Expo gives your phone for them.",
        "Feedback you send us: your message and any screenshots you attach.",
        "The version of these texts you accepted, and when.",
        "Your IP address, which is used to limit repeated log-in attempts and can appear in the security logs of the services we use.",
      ],
    },
    {
      heading: "On your device",
      paragraphs: [
        "The app keeps you logged in on your device. On Android and iOS it also remembers the accounts you use there, so you can switch between them. Both are stored encrypted. Your password is not saved.",
        "In a web browser, the log-in is kept in the browser\u2019s own storage. Log out when you use a shared computer.",
        "When you pick a picture or a screenshot, the app uses only the ones you choose.",
      ],
    },
    {
      heading: "What we do not collect",
      paragraphs: [
        "We do not ask for your age or date of birth, and the app does not read your location. There are no ads and no advertising or analytics trackers. We do not sell your information.",
      ],
    },
    {
      heading: "How we use it",
      bullets: [
        "To create and protect your account.",
        "To send you emails about your account, such as a verification code, a password reset code or a username reminder.",
        "To run Cubemeets and communities, and to show results and records.",
        "To answer feedback and fix problems.",
        "To keep the service safe and stop misuse.",
      ],
    },
    {
      heading: "Who can see it",
      paragraphs: ["Anyone, also without an account:"],
      bullets: [
        "A public Cubemeet: its name, description, place, dates and events. The names of the people in it are not shown.",
        "A public community, for a person who has its link: its name, description and picture.",
        "The same details of a private Cubemeet or community, for a person who has its link.",
        "A profile picture, for a person who has its exact web address. The addresses are long and random and we do not list them, but someone who can see your profile could copy one and share it.",
      ],
    },
    {
      heading: "Who can see it when logged in",
      paragraphs: ["Anyone with an account can see:"],
      bullets: [
        "your username, display name, bio and picture",
        "your friends, your communities, and your requests to join a community",
        "the Cubemeets you create, organize or join, with your times, results and records",
        "the meeting link and the instructions of a public Cubemeet",
      ],
    },
    {
      heading: "Private Cubemeets and communities",
      paragraphs: [
        "They are left out of lists, search and Home. They can still be named where they belong, such as on the profile or in the results of someone who took part. Anyone with an account who opens one there without the link sees its name, its picture or dates, and who organizes or owns it, but not the place.",
        "Who opened the link, or is in it, sees the rest. The organizers or the owner can make a new link; the old one then stops working.",
      ],
    },
    {
      heading: "What stays private",
      paragraphs: [
        "Your email address, notifications, feedback and unpublished Cubemeets are not shown to other users. A friend request is seen only by the two of you. An invitation is seen by you and the owner of the community.",
      ],
    },
    {
      heading: "Services we use",
      paragraphs: [
        "Supabase stores the data and files and runs the log-in. The data is kept in Singapore. Google\u2019s Gmail delivers our emails. Expo delivers the web version, and its servers see your IP address. They handle your information to provide these services to us.",
        "If you turn on phone notifications, Expo and Google bring them to your phone. They handle that address and the text of the message, which can include a person\u2019s name, and the name, date and place of a Cubemeet.",
        "We may also share information when the law requires it.",
      ],
    },
    {
      heading: "How long we keep it",
      paragraphs: [
        "We keep your information while your account exists. A picture you replace or remove is deleted, but a copy can stay at its old address for a short time, or on devices that already showed it.",
        "The address of your phone for notifications is deleted when you turn them off, log out or delete your account. Without a connection, logging out deletes it the next time you open the app.",
        "When you delete your account, these are deleted: your email address and log-in, username, display name, bio, picture, friends, notifications, community memberships, unpublished Cubemeets, your part in Cubemeets that have not finished, and the screenshots you sent.",
        "These stay, under the name \u201cDeleted User\u201d: your part in finished Cubemeets, with your times and results, what you wrote in them, and the text of your feedback.",
        "If someone asks for a username reminder or signs up again with your email address, we keep a scrambled code made from that address, to limit how many emails we send. It can stay after your account is deleted.",
      ],
    },
    {
      heading: "Your choices",
      bullets: [
        "Change your display name, bio and picture in the app.",
        "Log out, or remove a saved account from your phone.",
        "Delete your account in Settings.",
        "Write to us to ask what we keep about you, to get a copy, or to have something corrected or removed.",
      ],
    },
    {
      heading: "Children",
      paragraphs: [
        "Many cubers are young. If you are too young to agree to this yourself where you live, ask a parent or guardian first. A parent or guardian can write to us to see or delete a child\u2019s information.",
      ],
    },
    {
      heading: "Changes to this policy",
      paragraphs: [
        "We may change this policy. When a change matters, we will tell you in the app or by email before it applies.",
      ],
    },
    {
      heading: "Contact",
      paragraphs: [`Write to ${CONTACT_EMAIL}.`],
    },
  ],
};
