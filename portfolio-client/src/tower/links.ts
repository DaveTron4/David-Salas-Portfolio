export const EMAIL = "davidtnt970@gmail.com";
export const RESUME = "/Full_Stack_Software_Engineer_Resume.pdf";

export interface Link {
  label: string;
  href: string;
}

export const github: Link = { label: "GitHub", href: "https://github.com/DaveTron4" };
export const linkedin: Link = {
  label: "LinkedIn",
  href: "https://www.linkedin.com/in/david-salas-carrascal/",
};
export const resume: Link = { label: "Resume", href: RESUME };
export const email: Link = { label: "Email", href: `mailto:${EMAIL}` };

/** In the order shown on the monitor. */
export const contacts = [email, linkedin, github, resume];
