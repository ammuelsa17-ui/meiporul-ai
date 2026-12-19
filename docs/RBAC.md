# Role-Based Access Control (RBAC) — MEIPORUL AI

Location: `src/lib/auth/rbac.ts`

| Role | `workspace:read` | `workspace:write` | `notifications:manage` | `admin:demo_console` |
| :--- | :---: | :---: | :---: | :---: |
| `citizen` | Yes | Yes | Yes | No (`403`) |
| `researcher` | Yes | Yes | Yes | No (`403`) |
| `journalist` | Yes | Yes | Yes | No (`403`) |
| `admin` (`DEMO_ADMIN`) | Yes | Yes | Yes | **Current Demo Session Only** |

`DEMO_ADMIN` never grants database, cloud, or cross-session administrative access.
