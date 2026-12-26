import {
  queryString,
  queryValue,
  readPage,
  type QueryParams,
} from "@/features/marketplace/equipment";
import { isRole, type Role } from "@/lib/identity";

export type WorkspaceUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  roleVersion: number;
  createdAt: string;
  isCurrentUser: boolean;
};

export type RoleChange = {
  user: WorkspaceUser;
  previousRole: Role;
  changedBy: { id: string; name: string };
  changed: boolean;
};

export const usersPath = "/dashboard/admin/users";

export function readUsersQuery(params: QueryParams) {
  const role = queryValue(params.role);
  return {
    q: queryValue(params.q).slice(0, 120),
    role: isRole(role) ? role : "",
    sort: queryValue(params.sort) === "oldest" ? "oldest" : "newest",
    page: readPage(params.page),
  } as const;
}

export type UsersQuery = ReturnType<typeof readUsersQuery>;

export function usersQueryString(query: UsersQuery) {
  return queryString({
    q: query.q,
    role: query.role,
    sort: query.sort === "oldest" ? "oldest" : "",
    page: query.page > 1 ? String(query.page) : "",
  });
}

export function usersHref(query: UsersQuery) {
  return `${usersPath}${usersQueryString(query)}`;
}
