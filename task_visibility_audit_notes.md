# Task visibility audit notes

- Live admin whitelist rows: diogunawan@gmail.com has departmentId 30001 and departmentIds [30001]. irmadharmawirya@gmail.com has departmentId 3 and departmentIds [3,4,5].
- Live active staff audit confirmed Owen exists: personName Owen, personId EMP-LKV12T, userId 8970092, status Aktif, divisi Operation, departmentId NULL. Owen was not deleted.
- Live task distribution shows many legacy tasks with departmentId NULL. Other tasks use IDs 2, 3, 4, 5, and 30001. This explains why a non-owner admin with explicit scope [3,4,5] can see only employees represented by tasks assigned to those IDs, while tasks with NULL or 30001 are hidden.
- Florence, Erwin, and Eka appear in the visible scoped task results; several other employees have only NULL-department tasks. The repair should resolve legacy task scope from the assigned staff profile when possible, preserve explicit task departmentId when present, and keep owner unrestricted.
- The `listStaffProfiles` backend procedure currently returns all staff profiles ordered by name, so Owen's record exists at the backend; verify frontend mapping/query state before making any data mutation.
- A prior UI patch hides review/complete actions when task.status === "Selesai". Remaining work: implement effective department resolution for task listings and review authorization, verify employee/task rendering, add tests, and validate build.
