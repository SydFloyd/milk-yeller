import { FixedToolbarFeature, lexicalEditor } from "@payloadcms/richtext-lexical";
import type { CollectionConfig } from "payload";
import { authenticated, authenticatedOrPublished } from "@/cms/access";
import { draftVersions, publicationFields } from "@/cms/fields/shared-content";
import { slugField } from "@/cms/fields/slug";

export const PhotoCollections: CollectionConfig = {
  slug: "photo-collections",
  labels: {
    singular: "Photo collection",
    plural: "Photo collections",
  },
  admin: {
    defaultColumns: ["title", "publishedAt", "_status", "updatedAt"],
    group: "Photography",
    useAsTitle: "title",
  },
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticatedOrPublished,
    readVersions: authenticated,
    update: authenticated,
  },
  versions: draftVersions,
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
    },
    slugField,
    {
      name: "description",
      type: "textarea",
      required: true,
    },
    ...publicationFields,
    {
      type: "row",
      fields: [
        {
          name: "dateRange",
          type: "text",
          admin: {
            width: "50%",
          },
        },
        {
          name: "location",
          type: "text",
          admin: {
            width: "50%",
          },
        },
      ],
    },
    {
      name: "cover",
      type: "upload",
      relationTo: "media",
      required: true,
    },
    {
      name: "introduction",
      type: "richText",
      editor: lexicalEditor({
        admin: {
          placeholder: "Optional introductory note…",
        },
        features: ({ defaultFeatures }) => [...defaultFeatures, FixedToolbarFeature()],
      }),
    },
    {
      name: "photos",
      type: "array",
      required: true,
      minRows: 1,
      admin: {
        description: "Drag rows to set the sequence shown on the public site.",
        initCollapsed: true,
      },
      fields: [
        {
          name: "image",
          type: "upload",
          relationTo: "media",
          required: true,
        },
        {
          name: "display",
          type: "select",
          required: true,
          defaultValue: "standard",
          options: [
            { label: "Wide", value: "wide" },
            { label: "Standard", value: "standard" },
            { label: "Portrait", value: "portrait" },
          ],
        },
        {
          name: "captionOverride",
          type: "textarea",
          admin: {
            description: "Optional; otherwise the Media caption is used.",
          },
        },
        {
          name: "altOverride",
          type: "text",
          admin: {
            description: "Optional; otherwise the Media alt text is used.",
          },
        },
      ],
    },
  ],
};
