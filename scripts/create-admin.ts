import { getPayload } from "payload";
import config from "@payload-config";

const email = process.env.PAYLOAD_ADMIN_EMAIL?.trim().toLowerCase();
const name = process.env.PAYLOAD_ADMIN_NAME?.trim();
const password = process.env.PAYLOAD_ADMIN_PASSWORD;

if (!email || !name || !password) {
  throw new Error(
    "PAYLOAD_ADMIN_EMAIL, PAYLOAD_ADMIN_NAME, and PAYLOAD_ADMIN_PASSWORD are required.",
  );
}

if (password.length < 14) {
  throw new Error("PAYLOAD_ADMIN_PASSWORD must be at least 14 characters.");
}

const payload = await getPayload({ config });

try {
  const { totalDocs } = await payload.count({
    collection: "users",
    overrideAccess: true,
  });

  if (totalDocs !== 0) {
    throw new Error(
      "A Payload user already exists. This bootstrap command will not create another.",
    );
  }

  await payload.create({
    collection: "users",
    data: {
      email,
      name,
      password,
    },
    overrideAccess: true,
  });

  console.log("Created the first Payload administrator.");
} finally {
  await Promise.race([
    payload.destroy(),
    new Promise<void>((resolve) => {
      setTimeout(resolve, 5_000);
    }),
  ]);
}

process.exit(0);
