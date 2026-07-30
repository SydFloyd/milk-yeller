import { APIError, type CollectionConfig } from "payload";
import { authenticated } from "@/cms/access";

export const Media: CollectionConfig = {
  slug: "media",
  admin: {
    defaultColumns: ["filename", "alt", "capturedAt", "location", "updatedAt"],
    group: "Photography",
    useAsTitle: "filename",
  },
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  upload: {
    crop: true,
    displayPreview: true,
    focalPoint: true,
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    pasteURL: false,
  },
  hooks: {
    beforeDelete: [
      async ({ id, req }) => {
        const [articleReferences, galleryReferences] = await Promise.all([
          req.payload.count({
            collection: "articles",
            overrideAccess: true,
            req,
            where: {
              cover: {
                equals: id,
              },
            },
          }),
          req.payload.count({
            collection: "photo-collections",
            overrideAccess: true,
            req,
            where: {
              or: [
                {
                  cover: {
                    equals: id,
                  },
                },
                {
                  "photos.image": {
                    equals: id,
                  },
                },
              ],
            },
          }),
        ]);

        if (articleReferences.totalDocs || galleryReferences.totalDocs) {
          throw new APIError(
            "Remove this image from every article and photo collection before deleting it.",
            409,
            undefined,
            true,
          );
        }
      },
    ],
  },
  fields: [
    {
      name: "alt",
      type: "text",
      required: true,
      admin: {
        description: "Describe the photograph for someone who cannot see it.",
      },
    },
    {
      name: "caption",
      type: "textarea",
    },
    {
      type: "row",
      fields: [
        {
          name: "capturedAt",
          type: "date",
          admin: {
            date: {
              displayFormat: "MMM d, yyyy",
              pickerAppearance: "dayOnly",
            },
            width: "50%",
          },
        },
        {
          name: "location",
          type: "text",
          admin: {
            description: "Visitor-facing location; avoid private GPS-level detail.",
            width: "50%",
          },
        },
      ],
    },
    {
      type: "collapsible",
      label: "Camera metadata",
      admin: {
        initCollapsed: true,
      },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "camera",
              type: "text",
              admin: {
                width: "50%",
              },
            },
            {
              name: "lens",
              type: "text",
              admin: {
                width: "50%",
              },
            },
          ],
        },
        {
          type: "row",
          fields: [
            {
              name: "focalLength",
              type: "text",
              admin: {
                width: "25%",
              },
            },
            {
              name: "aperture",
              type: "text",
              admin: {
                width: "25%",
              },
            },
            {
              name: "shutterSpeed",
              type: "text",
              admin: {
                width: "25%",
              },
            },
            {
              name: "iso",
              type: "text",
              label: "ISO",
              admin: {
                width: "25%",
              },
            },
          ],
        },
      ],
    },
    {
      name: "legacyPath",
      type: "text",
      unique: true,
      index: true,
      admin: {
        hidden: true,
        readOnly: true,
      },
    },
  ],
};
