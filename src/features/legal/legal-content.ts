// The one version of the Terms and the Privacy Policy that a person accepts at sign-up with a
// single checkbox. The sign-up call stores it on the profile as `terms_version`. Change it
// whenever EITHER text changes in a way that needs a new acceptance. The "-draft" ending is
// dropped when the texts have been reviewed and are published (open item 13).
export const LEGAL_VERSION = "2026-12-08-draft";

export const LEGAL_DRAFT_DATE = "Draft of 8 December 2026";

export const LEGAL_DRAFT_NOTICE =
  "Draft, not legal advice. This text has not been reviewed by a lawyer and may change before CubeMeet opens to the public.";

export type LegalSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export type LegalContent = {
  title: string;
  sections: LegalSection[];
};

const CONTACT_SECTION: LegalSection = {
  heading: "Contact",
  paragraphs: ["Contact details will be added here before CubeMeet opens to the public."],
};

export const TERMS: LegalContent = {
  title: "Terms",
  sections: [
    {
      heading: "About CubeMeet",
      paragraphs: [
        "CubeMeet helps people organize and run cubing competitions and meetups. Some features are still being built, and features can change.",
        "By creating an account you agree to these Terms and to the Privacy Policy.",
      ],
    },
    {
      heading: "Your account",
      bullets: [
        "Give a real email address that you can read. We use it to verify your account and to help you get back in.",
        "Keep your password to yourself. You are responsible for what happens under your account.",
        "Your username is permanent. It can use 3 to 20 letters, numbers or underscores, and it must not be taken by someone else.",
      ],
    },
    {
      heading: "Your profile",
      paragraphs: [
        "Your display name, username, bio and profile picture can be seen by other people who are logged in. Do not put in anything that is illegal, hateful, or that pretends to be someone else.",
      ],
    },
    {
      heading: "Fair play and respect",
      paragraphs: ["When you use CubeMeet, do not:"],
      bullets: [
        "cheat, or enter results that are not true",
        "harass or threaten other people",
        "attack the service, scrape it, or get around its limits",
      ],
    },
    {
      heading: "What you post",
      paragraphs: [
        "You keep ownership of what you post. You give CubeMeet permission to store it and show it to other people as needed to run the service.",
      ],
    },
    {
      heading: "Competition records",
      paragraphs: [
        "Results are part of the record of a competition. If you delete your account, results can stay in that record under the name \u201cDeleted User\u201d, without your username, bio or picture.",
      ],
    },
    {
      heading: "Ending your account",
      paragraphs: [
        "You can delete your account. We can suspend or remove an account that breaks these Terms.",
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
        "We may change these Terms. When a change matters, we will ask you to accept the new version.",
      ],
    },
    CONTACT_SECTION,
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
        "Your email address, username and display name.",
        "Your password, in a protected form that we cannot read.",
        "An optional bio and profile picture, if you add them.",
        "The version of the Terms and Privacy Policy you accepted, and when.",
        "Your IP address, which is used to limit repeated log-in attempts and can appear in the security logs of our service providers.",
        "A sign-in session on your device, so you stay logged in. On Android and iOS it is stored encrypted.",
      ],
    },
    {
      heading: "What we do not ask for",
      paragraphs: ["We do not ask for your age or your date of birth."],
    },
    {
      heading: "How we use it",
      bullets: [
        "To create and protect your account.",
        "To send you emails about your account, such as a verification code, a password reset code or a username reminder.",
        "To run competitions and show results.",
        "To keep the service safe and stop misuse.",
      ],
    },
    {
      heading: "Who can see it",
      paragraphs: [
        "Your display name, username, bio and profile picture can be seen by other people who are logged in. People who are not logged in cannot see profiles.",
        "Profile pictures are stored in a public location. Anyone who has the exact web address of a picture can open it, even without logging in. The addresses are long and random, and CubeMeet does not list them, but a person who can see your profile could copy the address and share it.",
        "Your email address and password are never shown to other users.",
        "Results from competitions you take part in are visible as part of those competitions.",
      ],
    },
    {
      heading: "Services we use",
      paragraphs: [
        "We use Supabase to store data and to run log-in and file storage, and an email delivery provider to send our emails. They handle your information only to provide these services to us. We do not sell your information and we do not show ads.",
      ],
    },
    {
      heading: "How long we keep it",
      paragraphs: [
        "We keep your account information while your account exists. When you delete your account, your profile is anonymized, your profile picture is deleted, your username becomes free for others, and your sign-in details are removed. Competition results can stay under the name \u201cDeleted User\u201d.",
        "Your profile picture is kept until you replace it, remove it, or delete your account. When that happens the file is deleted, but a copy can stay available at its old address for a short time because of caching, and it can stay on devices that already showed it.",
      ],
    },
    {
      heading: "Your choices",
      bullets: [
        "You can change your display name, bio and profile picture in the app.",
        "You can log out of this device at any time.",
        "You can delete your account.",
      ],
    },
    {
      heading: "Changes to this policy",
      paragraphs: [
        "We may change this policy. When a change matters, we will ask you to accept the new version.",
      ],
    },
    CONTACT_SECTION,
  ],
};
