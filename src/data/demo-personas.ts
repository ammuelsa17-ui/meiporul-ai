import type { DemoPersona } from "@/types/domain";

/**
 * Predefined fictional demo personas.
 * Zero real PII, zero real credentials, zero real contact details.
 */
export const DEMO_PERSONAS: readonly DemoPersona[] = [
  {
    id: "30000000-0000-4000-8000-000000000001",
    personaCode: "PERSONA_CITIZEN",
    fictionalDisplayName: "Ananya Sundaram (Demo Citizen)",
    role: "citizen",
    avatarReference: "/avatars/demo-citizen.svg",
    description:
      "Fictional civic explorer reviewing district-level trends and verifying social media claims.",
    isFictional: true,
  },
  {
    id: "30000000-0000-4000-8000-000000000002",
    personaCode: "PERSONA_RESEARCHER",
    fictionalDisplayName: "Dr. Karthik Ramanathan (Demo Researcher)",
    role: "researcher",
    avatarReference: "/avatars/demo-researcher.svg",
    description:
      "Fictional policy researcher analyzing multi-year population-normalized rates and data quality flags.",
    isFictional: true,
  },
  {
    id: "30000000-0000-4000-8000-000000000003",
    personaCode: "PERSONA_JOURNALIST",
    fictionalDisplayName: "Meera Krishnan (Demo Journalist)",
    role: "journalist",
    avatarReference: "/avatars/demo-journalist.svg",
    description:
      "Fictional data journalist comparing districts side-by-side and exporting attributed reports.",
    isFictional: true,
  },
  {
    id: "30000000-0000-4000-8000-000000000004",
    personaCode: "PERSONA_ADMIN",
    fictionalDisplayName: "Senthil Velan (Demo Workspace Admin)",
    role: "admin",
    avatarReference: "/avatars/demo-admin.svg",
    description:
      "Fictional demo administrator restricted exclusively to the current isolated demo session sandbox.",
    isFictional: true,
  },
];
