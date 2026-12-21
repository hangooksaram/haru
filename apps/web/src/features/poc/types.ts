export type TemplateVariable = {
  id: string;
  type: string;
  label: string;
  description?: string;
  default: unknown;
};

export type TemplateValues = Record<string, string>;
