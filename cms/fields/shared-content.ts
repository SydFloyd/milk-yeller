import type { Field } from "payload";

export const publicationFields: Field[] = [
  {
    name: "publishedAt",
    type: "date",
    required: true,
    index: true,
    admin: {
      date: {
        displayFormat: "MMM d, yyyy",
        pickerAppearance: "dayOnly",
      },
      position: "sidebar",
    },
  },
  {
    name: "featured",
    type: "checkbox",
    defaultValue: false,
    admin: {
      position: "sidebar",
    },
  },
  {
    name: "sample",
    type: "checkbox",
    defaultValue: false,
    admin: {
      description: "Labels the starter content as sample material.",
      position: "sidebar",
    },
  },
  {
    name: "tags",
    type: "array",
    admin: {
      description: "Short topics used to describe this entry.",
    },
    fields: [
      {
        name: "value",
        type: "text",
        required: true,
      },
    ],
  },
];

export const draftVersions = {
  drafts: {
    autosave: {
      interval: 800,
    },
  },
  maxPerDoc: 30,
} as const;
