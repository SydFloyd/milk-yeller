import type { Access, Where } from "payload";

export const authenticated: Access = ({ req: { user } }) => user?.collection === "users";

export const self: Access = ({ req: { user } }) => {
  if (user?.collection !== "users") {
    return false;
  }

  return {
    id: {
      equals: user.id,
    },
  };
};

export function publishedContentWhere(): Where {
  return {
    and: [
      {
        _status: {
          equals: "published",
        },
      },
      {
        publishedAt: {
          less_than_equal: new Date().toISOString(),
        },
      },
    ],
  };
}

export const authenticatedOrPublished: Access = ({ req: { user } }) => {
  if (user?.collection === "users") {
    return true;
  }

  return publishedContentWhere();
};
