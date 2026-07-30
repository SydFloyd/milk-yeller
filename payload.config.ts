import { postgresAdapter } from "@payloadcms/db-postgres";
import { FixedToolbarFeature, lexicalEditor } from "@payloadcms/richtext-lexical";
import { s3Storage } from "@payloadcms/storage-s3";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildConfig } from "payload";
import sharp from "sharp";
import { Articles } from "@/cms/collections/Articles";
import { Media } from "@/cms/collections/Media";
import { PhotoCollections } from "@/cms/collections/PhotoCollections";
import { Users } from "@/cms/collections/Users";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

function normalizeOrigin(value: string) {
  return new URL(value).origin;
}

const serverURL = normalizeOrigin(
  process.env.NEXT_PUBLIC_SERVER_URL ??
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000"),
);

const allowedOrigins = Array.from(
  new Set(
    [
      serverURL,
      "https://milk-yeller.com",
      process.env.VERCEL_URL
        ? normalizeOrigin(`https://${process.env.VERCEL_URL}`)
        : undefined,
    ].filter((value): value is string => Boolean(value)),
  ),
);

const r2Environment = {
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  bucket: process.env.R2_BUCKET,
  endpoint: process.env.R2_ENDPOINT,
  publicURL: process.env.R2_PUBLIC_URL?.replace(/\/+$/, ""),
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
};

const migrationOnly = process.env.PAYLOAD_MIGRATING === "true";
const r2Enabled = !migrationOnly && Object.values(r2Environment).every(Boolean);
const databaseURL = process.env.DATABASE_URL;

if (
  databaseURL &&
  !migrationOnly &&
  decodeURIComponent(new URL(databaseURL).username) !== "milk_yeller_runtime"
) {
  throw new Error(
    "DATABASE_URL must use the restricted milk_yeller_runtime role. Set PAYLOAD_MIGRATING=true only for owner-run migration commands.",
  );
}

if (
  process.env.NODE_ENV === "production" &&
  !migrationOnly &&
  !process.env.PAYLOAD_SECRET
) {
  throw new Error("PAYLOAD_SECRET is required in production.");
}

if (process.env.NODE_ENV === "production" && !databaseURL) {
  throw new Error("DATABASE_URL is required in production.");
}

if (process.env.NODE_ENV === "production" && !migrationOnly && !r2Enabled) {
  throw new Error("All R2 environment variables are required in production.");
}

export default buildConfig({
  admin: {
    importMap: {
      baseDir: dirname,
    },
    meta: {
      titleSuffix: "— Milk Yeller",
    },
    user: Users.slug,
  },
  collections: [Users, Media, Articles, PhotoCollections],
  cors: allowedOrigins,
  csrf: allowedOrigins,
  db: postgresAdapter({
    disableCreateDatabase: true,
    migrationDir: path.resolve(dirname, "migrations"),
    pool: {
      connectionString: databaseURL ?? "",
      max: 5,
    },
    push: false,
  }),
  editor: lexicalEditor({
    features: ({ defaultFeatures }) => [...defaultFeatures, FixedToolbarFeature()],
  }),
  plugins: [
    s3Storage({
      alwaysInsertFields: true,
      bucket: r2Environment.bucket ?? "",
      clientUploads: {
        access: ({ req }) => req.user?.collection === Users.slug,
      },
      collections: {
        media: {
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename: mediaFilename, prefix }) => {
            const key = prefix ? `${prefix}/${mediaFilename}` : mediaFilename;
            const encodedKey = key
              .split("/")
              .map((segment) => encodeURIComponent(segment))
              .join("/");

            return `${r2Environment.publicURL}/${encodedKey}`;
          },
          prefix: "media",
        },
      },
      config: {
        credentials: {
          accessKeyId: r2Environment.accessKeyId ?? "",
          secretAccessKey: r2Environment.secretAccessKey ?? "",
        },
        endpoint: r2Environment.endpoint,
        forcePathStyle: true,
        region: "auto",
      },
      enabled: r2Enabled,
    }),
  ],
  secret: process.env.PAYLOAD_SECRET ?? "local-development-only",
  serverURL,
  sharp,
  upload: {
    abortOnLimit: true,
    limits: {
      fileSize: 25 * 1024 * 1024,
    },
  },
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
});
