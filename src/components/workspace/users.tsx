import Form from "next/form";
import Link from "next/link";

import {
  UserRoleAction,
  UserRoleFeedback,
} from "@/components/workspace/user-role-action";
import {
  usersHref,
  usersPath,
  usersQueryString,
  type UsersQuery,
  type WorkspaceUser,
} from "@/features/dashboard/users";
import { privateMarketplaceRequest } from "@/features/marketplace/api";
import type { Page } from "@/features/marketplace/equipment";
import { roleLabel, roles } from "@/lib/identity";
import { WorkspaceFailure, WorkspacePager, WorkspaceTable } from "./records";
import { WorkspaceAvatar } from "./workspace-avatar";

const registeredDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dhaka",
});

export async function WorkspaceUsers({ query }: { query: UsersQuery }) {
  const result = await privateMarketplaceRequest<Page<WorkspaceUser>>(
    `/api/admin/users${usersQueryString(query)}`,
  );
  const filtered = Boolean(query.q || query.role);
  return (
    <section className="dashboard-panel" aria-label="User management">
      <Form
        action={usersPath}
        className="workspace-filters user-filters"
        scroll={false}
        key={`${query.q}:${query.role}:${query.sort}`}
      >
        <label className="form-field">
          Search by name or email
          <input
            name="q"
            type="search"
            maxLength={120}
            defaultValue={query.q}
          />
        </label>
        <label className="form-field">
          Role
          <select name="role" defaultValue={query.role}>
            <option value="">All roles</option>
            {roles.map((role) => (
              <option key={role} value={role}>
                {roleLabel[role]}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          Sort by
          <select name="sort" defaultValue={query.sort}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </label>
        <button className="button button-secondary" type="submit">
          Search
        </button>
      </Form>
      {!result.ok ? (
        <WorkspaceFailure error={result.error} />
      ) : (
        <UserRoleFeedback key={usersHref(query)}>
          {result.value.data.length ? (
            <WorkspaceTable
              label="All user records"
              columns={["Name", "Email", "Role", "Registered", "Manage"]}
              sort={{
                column: "Registered",
                direction: query.sort === "oldest" ? "ascending" : "descending",
              }}
              rows={result.value.data.map((user) => ({
                id: user.id,
                cells: [
                  <div className="record-name user-name" key="name">
                    <WorkspaceAvatar name={user.name} />
                    <div>
                      <strong>{user.name}</strong>
                      {user.isCurrentUser ? <small>Your account</small> : null}
                    </div>
                  </div>,
                  user.email,
                  roleLabel[user.role],
                  <time key="registered" dateTime={user.createdAt}>
                    {registeredDate.format(new Date(user.createdAt))}
                  </time>,
                  <UserRoleAction key="action" user={user} />,
                ],
              }))}
            />
          ) : (
            <div className="workspace-empty">
              <h2>
                {query.page > 1 && result.value.pagination.totalItems
                  ? "No users on this page"
                  : filtered
                    ? "No users match these filters"
                    : "No users yet"}
              </h2>
              {filtered ? (
                <Link className="button button-secondary" href={usersPath}>
                  Clear filters
                </Link>
              ) : null}
            </div>
          )}
          <WorkspacePager
            pagination={result.value.pagination}
            href={(page) => usersHref({ ...query, page })}
          />
        </UserRoleFeedback>
      )}
    </section>
  );
}
