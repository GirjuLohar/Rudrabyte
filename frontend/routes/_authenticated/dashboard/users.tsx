import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminHeader, LoadError, Loading, errorText } from "@/components/admin/ui";
import { userCreate, userDelete, userSetRoles, usersList } from "@backend/functions/cms.functions";
import { ALL_ROLES, ROLE_LABELS, type Role } from "@backend/shared/cms/schema";

export const Route = createFileRoute("/_authenticated/dashboard/users")({
  component: UsersPage,
});

const ROLE_HELP: Record<Role, string> = {
  super_admin: "Everything, including users and roles.",
  admin: "All content, enquiries and site settings.",
  content_editor: "Pages, services, projects, blog and other content.",
  project_manager: "Projects, case studies and the media library.",
  lead_manager: "Enquiries, notes, follow-ups and the activity log.",
};

function RolePicker({ value, onChange }: { value: Role[]; onChange: (r: Role[]) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-medium">Roles</legend>
      {ALL_ROLES.map((r) => (
        <label key={r} className="flex items-start gap-3 rounded-md border p-2.5 text-sm">
          <Checkbox
            checked={value.includes(r)}
            onCheckedChange={(on) => onChange(on ? [...value, r] : value.filter((x) => x !== r))}
            className="mt-0.5"
          />
          <span>
            <span className="font-medium">{ROLE_LABELS[r]}</span>
            <span className="text-muted-foreground block text-xs">{ROLE_HELP[r]}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

function UsersPage() {
  const queryClient = useQueryClient();
  const list = useServerFn(usersList);
  const create = useServerFn(userCreate);
  const setRoles = useServerFn(userSetRoles);
  const remove = useServerFn(userDelete);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["users"],
    queryFn: () => list(),
  });
  const [adding, setAdding] = useState<{ email: string; password: string; roles: Role[] } | null>(
    null,
  );
  const [editing, setEditing] = useState<{ id: string; email: string; roles: Role[] } | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["users"] });
  const onError = (e: unknown) => toast.error(errorText(e));

  const createMutation = useMutation({
    mutationFn: (input: NonNullable<typeof adding>) => create({ data: input }),
    onSuccess: async () => {
      await refresh();
      setAdding(null);
      toast.success("User added. Share the temporary password with them privately.");
    },
    onError,
  });
  const rolesMutation = useMutation({
    mutationFn: (input: { userId: string; roles: Role[] }) => setRoles({ data: input }),
    onSuccess: async () => {
      await refresh();
      setEditing(null);
      toast.success("Roles updated");
    },
    onError,
  });
  const deleteMutation = useMutation({
    mutationFn: (userId: string) => remove({ data: { userId } }),
    onSuccess: async () => {
      await refresh();
      toast.success("User removed");
    },
    onError,
  });

  return (
    <div>
      <AdminHeader
        title="Users & roles"
        description="Who can sign in to the admin area and what they can do. Permissions are checked on the server for every action."
      >
        <Button onClick={() => setAdding({ email: "", password: "", roles: [] })}>
          <Plus /> Add user
        </Button>
      </AdminHeader>

      {isLoading ? (
        <Loading />
      ) : error ? (
        <LoadError error={error} retry={() => void refetch()} />
      ) : (
        <ul className="divide-y rounded-lg border">
          {(data ?? []).map((u) => (
            <li
              key={u.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 sm:px-4"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {u.email}
                  {u.isYou ? (
                    <span className="text-muted-foreground font-normal"> (you)</span>
                  ) : null}
                </p>
                <p className="text-muted-foreground text-xs">
                  {u.roles.length ? u.roles.map((r) => ROLE_LABELS[r]).join(", ") : "No access"}
                </p>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditing({ id: u.id, email: u.email, roles: u.roles })}
                >
                  Change roles
                </Button>
                {!u.isYou ? (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Remove ${u.email}`}
                    onClick={() => {
                      if (
                        window.confirm(`Remove ${u.email}? They will no longer be able to sign in.`)
                      )
                        deleteMutation.mutate(u.id);
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={adding !== null} onOpenChange={(o) => !o && setAdding(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {adding ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate(adding);
              }}
            >
              <DialogHeader>
                <DialogTitle>Add user</DialogTitle>
              </DialogHeader>
              <div className="my-4 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="user-email">Email</Label>
                  <Input
                    id="user-email"
                    type="email"
                    required
                    value={adding.email}
                    onChange={(e) => setAdding({ ...adding, email: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="user-password">Temporary password</Label>
                  <Input
                    id="user-password"
                    type="text"
                    required
                    minLength={10}
                    autoComplete="off"
                    value={adding.password}
                    onChange={(e) => setAdding({ ...adding, password: e.target.value })}
                  />
                  <p className="text-muted-foreground text-xs">
                    At least 10 characters. Ask them to change it after their first sign-in.
                  </p>
                </div>
                <RolePicker
                  value={adding.roles}
                  onChange={(roles) => setAdding({ ...adding, roles })}
                />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={createMutation.isPending || !adding.roles.length}>
                  Add user
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {editing ? (
            <>
              <DialogHeader>
                <DialogTitle>Roles for {editing.email}</DialogTitle>
              </DialogHeader>
              <RolePicker
                value={editing.roles}
                onChange={(roles) => setEditing({ ...editing, roles })}
              />
              <DialogFooter>
                <Button
                  disabled={rolesMutation.isPending}
                  onClick={() => rolesMutation.mutate({ userId: editing.id, roles: editing.roles })}
                >
                  Save roles
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
