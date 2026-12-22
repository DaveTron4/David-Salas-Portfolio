export const EMAIL = "davidtnt970@gmail.com";
export const RESUME = "/Full_Stack_Software_Engineer_Resume.pdf";

export interface Link {
  label: string;
  /** What the computer on the desk shows beside the label. */
  detail: string;
  href: string;
}

export const github: Link = { label: "GitHub", detail: "DaveTron4", href: "https://github.com/DaveTron4" };
export const linkedin: Link = {
  label: "LinkedIn",
  detail: "david-salas-carrascal",
  href: "https://www.linkedin.com/in/david-salas-carrascal/",
};
export const resume: Link = { label: "Resume", detail: "PDF", href: RESUME };
export const email: Link = { label: "Email", detail: EMAIL, href: `mailto:${EMAIL}` };

/** In the order shown on the computer. */
export const contacts = [email, linkedin, github, resume];
