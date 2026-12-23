/** Logo of each skill, by its name in the data files. Skills without a logo have no sticker. */
const LOGOS: Record<string, string | string[]> = {
  "Power Apps": "powerapps", "Power Automate": "powerautomate", SharePoint: "sharepoint",
  HTML: "html", HTML5: "html", CSS: "css", CSS3: "css", JavaScript: "javascript", Git: "git", "Git / GitHub": ["git", "github"],
  Android: "android", "Native Android": "android", Java: "java", Kotlin: "kotlin", Python: "python", "C++": "cpp", "C / C++": "cpp",
  Arduino: "arduino", "JSON-LD": "jsonld", TeamViewer: "teamviewer", Slack: "slack", Jira: "jira", Zendesk: "zendesk", "Windows Server": "windows",
  WordPress: "wordpress", Squarespace: "squarespace", TypeScript: "typescript", "React / React 19": "react", "React Native": "react",
  "Next.js": "nextjs", TailwindCSS: "tailwind", Bootstrap: "bootstrap", "Three.js": "three", "Framer Motion": "framer", Angular: "angular",
  "Node.js": "node", "Express.js": "express", FastAPI: "fastapi", Flask: "flask", "Java (Spring Boot)": ["java", "spring"], Rust: "rust",
  "AWS (EC2, Lambda, S3)": "aws", Docker: "docker", Terraform: "terraform", "Proxmox VE": "proxmox", "Linux (Ubuntu, Arch)": "linux", Tailscale: "tailscale",
  PostgreSQL: "postgresql", MySQL: "mysql", MongoDB: "mongodb", Supabase: "supabase", Databricks: "databricks", SQLite: "sqlite",
  "Unity (C#)": ["unity", "csharp"], "Meta Quest 3 (AR/VR)": "meta", n8n: "n8n", "OpenAI API": "openai", "NumPy / Pandas": ["numpy", "pandas"],
  Postman: "postman", Vercel: "vercel", Netlify: "netlify", Render: "render", Figma: "figma", "Power BI": "powerbi",
};
export const logosOf = (skill: string) => [LOGOS[skill] ?? []].flat();
