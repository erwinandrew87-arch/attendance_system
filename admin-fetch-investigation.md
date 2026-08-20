# Admin fetch investigation

- Opened `https://3000-iisrpdzs2lsa9jc20juow-13e213e7.sg1.manus.computer/mockup/admin?from_webdev=1`.
- The page currently shows the Admin login screen, not the authenticated dashboard, in the sandbox browser.
- Recent `.manus-logs/networkRequests.log` entries contain `Failed to fetch` for large batched requests including `attendance.getAdminAnalytics` and for `tasks.listChatMessages`.
- The server log has no corresponding runtime exception in its recent tail; it shows the dev server running and TypeScript restarting successfully.
- The failure may be caused by one or more batched tRPC queries failing together, so reproduction after authentication and isolated request testing are required.
