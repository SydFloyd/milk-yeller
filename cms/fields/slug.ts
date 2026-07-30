import type { TextField } from "payload";

export function formatSlug(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const slugField: TextField = {
  name: "slug",
  type: "text",
  required: true,
  unique: true,
  index: true,
  admin: {
    description: "Used in the public URL. Generated from the title when left blank.",
    position: "sidebar",
  },
  hooks: {
    beforeValidate: [
      ({ siblingData, value }) => {
        const source =
          typeof value === "string" && value.trim()
            ? value
            : typeof siblingData?.title === "string"
              ? siblingData.title
              : "";

        return formatSlug(source);
      },
    ],
  },
};
