import { FixedToolbarFeature, lexicalEditor } from "@payloadcms/richtext-lexical";
import type { CollectionConfig } from "payload";
import { authenticated, authenticatedOrPublished } from "@/cms/access";
import { draftVersions, publicationFields } from "@/cms/fields/shared-content";
import { slugField } from "@/cms/fields/slug";

export const Articles: CollectionConfig = {
  slug: "articles",
  admin: {
    defaultColumns: ["title", "publishedAt", "_status", "updatedAt"],
    group: "Content",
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
      admin: {
        description: "Used on index pages, in search results, and for social sharing.",
      },
    },
    ...publicationFields,
    {
      name: "cover",
      type: "upload",
      relationTo: "media",
    },
    {
      name: "body",
      type: "richText",
      required: true,
      editor: lexicalEditor({
        admin: {
          placeholder: "Write the article… Markdown shortcuts work here.",
        },
        features: ({ defaultFeatures }) => [...defaultFeatures, FixedToolbarFeature()],
      }),
    },
  ],
};
