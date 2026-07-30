import type { CollectionConfig } from "payload";
import { self } from "@/cms/access";

export const Users: CollectionConfig = {
  slug: "users",
  auth: {
    lockTime: 10 * 60 * 1000,
    maxLoginAttempts: 5,
    tokenExpiration: 8 * 60 * 60,
  },
  admin: {
    group: "System",
    useAsTitle: "email",
  },
  access: {
    admin: ({ req: { user } }) => user?.collection === "users",
    create: () => false,
    delete: () => false,
    read: self,
    update: self,
  },
  fields: [
    {
      name: "name",
      type: "text",
      required: true,
    },
  ],
};
