export type TimelineEntry = {
  company: string;
  role: string;
  start: string; // "YYYY-MM"
  end: string | null; // "YYYY-MM", null = current
  line: string;
};

export const profile = {
  name: "Akash Jain",
  tagline: "Backend engineer who has worked on card, UPI and marketplace payments.",
  location: "Amsterdam" as const,
  links: {
    email: "akashmjain.official@gmail.com",
    linkedin: "https://www.linkedin.com/in/akashmjain",
    github: "https://github.com/ajcode404",
  },
  timeline: [
    {
      company: "Catawiki",
      role: "Software Engineer II",
      start: "2026-06",
      end: null,
      line: "Checkout, payouts and tax reporting for an online marketplace.",
    },
    {
      company: "Toast",
      role: "Senior Software Engineer",
      start: "2025-10",
      end: "2026-05",
      line: "Payments and payment reporting for restaurant point-of-sale; tech lead for a small team.",
    },
    {
      company: "Toast",
      role: "Software Engineer II",
      start: "2023-04",
      end: "2025-10",
      line: "Payments and payment reporting for restaurant point-of-sale.",
    },
    {
      company: "Toast",
      role: "Software Engineer",
      start: "2022-06",
      end: "2023-04",
      line: "Payments and payment reporting for restaurant point-of-sale.",
    },
    {
      company: "Ezetap",
      role: "Software Development Engineer",
      start: "2021-03",
      end: "2022-05",
      line: "Card-not-present and UPI payment integrations.",
    },
    {
      company: "MountBlue Technologies",
      role: "Software Engineer Trainee",
      start: "2020-12",
      end: "2021-03",
      line: "",
    },
  ] satisfies TimelineEntry[] as TimelineEntry[],
  skills: [
    { group: "Languages", items: ["Java", "Kotlin", "Ruby", "TypeScript", "SQL"] },
    { group: "Frameworks", items: ["Spring Boot", "Dropwizard", "Apache Camel", "Ruby on Rails"] },
    { group: "Data & messaging", items: ["Apache Pulsar", "PostgreSQL", "DynamoDB", "Snowflake"] },
    { group: "Cloud & ops", items: ["AWS", "Terraform", "Docker", "Datadog"] },
  ],
};
