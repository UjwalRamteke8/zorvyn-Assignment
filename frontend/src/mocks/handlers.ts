import { setupServer } from "msw";
import { http } from "msw";

// Per-request mTLS mock mode: URL search param > process env > "ok".
// Allowed values: "ok", "cert-missing", "cert-revoked"
// This is evaluated on each handler invocation so the mode can be changed
// at runtime by navigating with ?mtlsMode=cert-missing or ?mtlsMode=cert-revoked.
const getMockMTLSMode = (req: import("msw").RequestInfo): "ok" | "cert-missing" | "cert-revoked" => {
  try {
    const searchParams = new URL(req as string, "http://localhost").searchParams;
    const urlMode = searchParams.get("mtlsMode") as "ok" | "cert-missing" | "cert-revoked" | undefined;
    if (urlMode) return urlMode;
  } catch {}
  const envMode = process.env.VITE_MTLS_MOCK_MODE as "ok" | "cert-missing" | "cert-revoked" | undefined;
  return envMode || "ok";
};

export const handlers = [
  // Auth handlers
  http.post("/auth/register-admin", async (req, res, ctx) => {
    const body = (await req.json()) as {
      name: string;
      email: string;
      role?: string;
    };

    const assignedRole =
      ["admin", "analyst", "viewer"].includes(body.role)
        ? body.role
        : "viewer";

    const user = {
      id: `user-${Math.floor(Math.random() * 1000)}`,
      email: body.email,
      name: body.name,
      role: assignedRole as "admin" | "analyst" | "viewer",
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as const;

    return res(
      ctx.json({
        success: true,
        message: "User registered successfully",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: "Active",
        },
      })
    );
  }),

  http.post("/auth/login", async (req, res, ctx) => {
    const body = (await req.json()) as { firebaseIdToken: string };
    const { firebaseIdToken } = body;

    let email: string;
    try {
      const decoded = JSON.parse(
        Buffer.from(firebaseIdToken.split(".")[1], "base64").toString(),
      );
      email = decoded.email;
    } catch {
      email = `user-${Math.floor(Math.random() * 1000)}@zorvyn.com`;
    }

    const user = mockUsers.find((u) => u.email === email) || mockUsers[0];

    return res(
      ctx.json({
        success: true,
        message: "Login successful",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.isActive ? "Active" : "Inactive",
        },
        token: `mock-jwt-token-${user.id}`,
      })
    );
  }),

  http.post("/auth/firebase-verify", async (req, res, ctx) => {
    const body = (await req.json()) as { idToken: string };
    const { idToken } = body;

    try {
      const decoded = JSON.parse(
        Buffer.from(idToken.split(".")[1], "base64").toString(),
      );
      const user = mockUsers.find((u) => u.email === decoded.email);

      if (!user) {
        return res(
          ctx.status(404),
          ctx.json({
            success: false,
            message: "User not found in database",
            statusCode: 404,
            timestamp: new Date().toISOString(),
          })
        );
      }

      return res(
        ctx.json({
          success: true,
          message: "User verified successfully",
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            status: user.isActive ? "Active" : "Inactive",
          },
          token: `mock-jwt-token-${user.id}`,
        })
      );
    } catch {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message: "Invalid token or authentication error",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }
  }),

  http.get("/auth/me", async (req, res, ctx) => {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.replace("Bearer ", "");
    const userId = token.replace("mock-jwt-token-", "");
    const user = mockUsers.find((u) => u.id === userId);

    if (!user) {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message: "Not authorized, no token",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }

    return res(
      ctx.json({
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.isActive ? "Active" : "Inactive",
        },
      })
    );
  }),

  http.post("/auth/logout", async (req, res, ctx) => {
    return res(ctx.json({ success: true, message: "Logged out" }));
  }),

  // Records handlers
  http.get("/records", async (req, res, ctx) => {
    const url = new URL(req.url as string, "http://localhost");
    const type = url.searchParams.get("type") as string | null;
    const category = url.searchParams.get("category") as string | null;
    const from = url.searchParams.get("from") as string | null;
    const to = url.searchParams.get("to") as string | null;
    const page = parseInt(url.searchParams.get("page") || "1");
    const limit = parseInt(url.searchParams.get("limit") || "10");

    const authHeader = req.headers.get("authorization") || "";
    const userToken = authHeader.replace("Bearer ", "");
    const userId = userToken.replace("mock-jwt-token-", "");

    const user = mockUsers.find((u) => u.id === userId);
    if (!user) {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message: "Not authorized",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }

    let filteredRecords = allRecords.filter(
      (record) => record.createdBy === userId,
    );

    // Role enforcement
    if (user.role === "viewer") {
      // Viewer sees only their own records (already filtered)
    } else if (user.role === "analyst") {
      // Analyst sees their own records
    }
    // Admins see all records

    // Apply filters
    if (type && type !== "all") {
      filteredRecords = filteredRecords.filter((r) => r.type === type);
    }

    if (category) {
      filteredRecords = filteredRecords.filter((r) => r.category === category);
    }

    if (from) {
      filteredRecords = filteredRecords.filter((r) => r.date >= from);
    }

    if (to) {
      filteredRecords = filteredRecords.filter((r) => r.date <= to);
    }

    // Sort by date descending
    filteredRecords.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );

    // Pagination
    const totalCount = filteredRecords.length;
    const totalPages = Math.ceil(totalCount / limit);
    const startIndex = (page - 1) * limit;
    const pageRecords = filteredRecords.slice(startIndex, startIndex + limit);

    return res(
      ctx.json({
        success: true,
        data: pageRecords,
        totalCount,
        page,
        limit,
        totalPages,
      })
    );
  }),

  http.post("/records", async (req, res, ctx) => {
    const body = (await req.json()) as {
      description: string;
      amount: number;
      type: string;
      category: string;
      date: string;
    };

    const authHeader = req.headers.get("authorization") || "";
    const userToken = authHeader.replace("Bearer ", "");
    const userId = userToken.replace("mock-jwt-token-", "");

    const user = mockUsers.find((u) => u.id === userId);
    if (!user) {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message: "Not authorized",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }

    // Role enforcement: only admin and analyst can create records
    if (user.role === "viewer") {
      return res(
        ctx.status(403),
        ctx.json({
          success: false,
          message: "Forbidden: Insufficient permissions",
          statusCode: 403,
          timestamp: new Date().toISOString(),
        })
      );
    }

    const record: FinancialRecord = {
      id: `rec-${Math.floor(Math.random() * 10000)}`,
      description: body.description,
      amount: body.amount,
      type: body.type,
      category: body.category,
      date: body.date,
      createdBy: userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    allRecords.push(record);

    return res(
      ctx.json({
        success: true,
        message: "Financial record created successfully",
        data: record,
      })
    );
  }),

  http.get("/records/:id", async (req, res, ctx) => {
    const { id } = req.params as { id: string };
    const authHeader = req.headers.get("authorization") || "";
    const userToken = authHeader.replace("Bearer ", "");
    const userId = userToken.replace("mock-jwt-token-", "");

    const user = mockUsers.find((u) => u.id === userId);
    if (!user) {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message: "Not authorized",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }

    const record = allRecords.find((r) => r.id === id);
    if (!record) {
      return res(
        ctx.status(404),
        ctx.json({
          success: false,
          message: "Record not found",
          statusCode: 404,
          timestamp: new Date().toISOString(),
        })
      );
    }

    // Role enforcement: viewer can only see their own records
    if (user.role === "viewer" && record.createdBy !== userId) {
      return res(
        ctx.status(403),
        ctx.json({
          success: false,
          message: "Forbidden: Insufficient permissions",
          statusCode: 403,
          timestamp: new Date().toISOString(),
        })
      );
    }

    return res(
      ctx.json({
        success: true,
        data: record,
      })
    );
  }),

  http.put("/records/:id", async (req, res, ctx) => {
    const { id } = req.params as { id: string };
    const body = (await req.json()) as {
      description?: string;
      amount?: number;
      type?: string;
      category?: string;
      date?: string;
    };

    const authHeader = req.headers.get("authorization") || "";
    const userToken = authHeader.replace("Bearer ", "");
    const userId = userToken.replace("mock-jwt-token-", "");

    const user = mockUsers.find((u) => u.id === userId);
    if (!user) {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message: "Not authorized",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }

    // Role enforcement: only admin can update records
    if (user.role !== "admin") {
      return res(
        ctx.status(403),
        ctx.json({
          success: false,
          message: "Forbidden: Admin only",
          statusCode: 403,
          timestamp: new Date().toISOString(),
        })
      );
    }

    const recordIndex = allRecords.findIndex((r) => r.id === id);
    if (recordIndex === -1) {
      return res(
        ctx.status(404),
        ctx.json({
          success: false,
          message: "Record not found",
          statusCode: 404,
          timestamp: new Date().toISOString(),
        })
      );
    }

    allRecords[recordIndex] = {
      ...allRecords[recordIndex],
      ...body,
      updatedAt: new Date().toISOString(),
    };

    return res(
      ctx.json({
        success: true,
        message: "Record updated",
        data: allRecords[recordIndex],
      })
    );
  }),

  http.delete("/records/:id", async (req, res, ctx) => {
    const { id } = req.params as { id: string };

    const authHeader = req.headers.get("authorization") || "";
    const userToken = authHeader.replace("Bearer ", "");
    const userId = userToken.replace("mock-jwt-token-", "");

    const user = mockUsers.find((u) => u.id === userId);
    if (!user) {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message: "Not authorized",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }

    // Role enforcement: only admin can delete records
    if (user.role !== "admin") {
      return res(
        ctx.status(403),
        ctx.json({
          success: false,
          message: "Forbidden: Admin only",
          statusCode: 403,
          timestamp: new Date().toISOString(),
        })
      );
    }

    const recordIndex = allRecords.findIndex((r) => r.id === id);
    if (recordIndex === -1) {
      return res(
        ctx.status(404),
        ctx.json({
          success: false,
          message: "Record not found",
          statusCode: 404,
          timestamp: new Date().toISOString(),
        })
      );
    }

    allRecords.splice(recordIndex, 1);

    return res(
      ctx.json({
        success: true,
        message: "Record deleted successfully",
      })
    );
  }),

  // Dashboard handlers
  http.get("/dashboard/summary", async (req, res, ctx) => {
    const authHeader = req.headers.get("authorization") || "";
    const userToken = authHeader.replace("Bearer ", "");
    const userId = userToken.replace("mock-jwt-token-", "");

    const user = mockUsers.find((u) => u.id === userId);
    if (!user) {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message: "Not authorized",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }

    const userRecords = allRecords.filter(
      (r) => r.createdBy === userId,
    );

    const totalIncome = userRecords
      .filter((r) => r.type === "income")
      .reduce((sum, r) => sum + r.amount, 0);

    const totalExpenses = userRecords
      .filter((r) => r.type === "expense")
      .reduce((sum, r) => sum + r.amount, 0);

    const netBalance = totalIncome - totalExpenses;

    const categoryBreakdown = userRecords
      .reduce(
        (acc, r) => {
          acc[r.category] = (acc[r.category] || 0) + r.amount;
          return acc;
        },
        {} as Record<string, number>,
      );

    return res(
      ctx.json({
        success: true,
        data: {
          overview: {
            totalIncome,
            totalExpenses,
            netBalance,
          },
          categoryBreakdown,
          recordCount: userRecords.length,
        },
      })
    );
  }),

  http.get("/dashboard/trends", async (req, res, ctx) => {
    const url = new URL(req.url as string, "http://localhost");
    const period = url.searchParams.get("period") as string | null || "daily";
    const from = url.searchParams.get("from") as string | null || "2024-01-01";
    const to = url.searchParams.get("to") as string | null || "2024-12-31";

    const authHeader = req.headers.get("authorization") || "";
    const userToken = authHeader.replace("Bearer ", "");
    const userId = userToken.replace("mock-jwt-token-", "");

    const user = mockUsers.find((u) => u.id === userId);
    if (!user) {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message: "Not authorized",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }

    const userRecords = allRecords.filter(
      (r) =>
        new Date(r.date).getTime() >= new Date(from).getTime() &&
        new Date(r.date).getTime() <= new Date(to).getTime(),
    );

    const trends = userRecords.reduce(
      (acc, r) => {
        const key = `${r.type}-${r.category}`;
        if (!acc[key]) {
          acc[key] = { type: r.type, category: r.category, amount: 0, months: new Map() };
        }
        acc[key].amount += r.amount;
        const monthKey = `${r.date.split("-")[1]}-${r.date.split("-")[0]}`;
        acc[key].months.set(monthKey, (acc[key].months.get(monthKey) || 0) + r.amount);
        return acc;
      },
      {} as Record<string, { type: string; category: string; amount: number; months: Map<string, number> }>,
    );

    const result = Object.values(trends).map((item) => {
      const totalAmount =
        item.months.size > 0 ? item.amount / item.months.size : item.amount;
      return {
        year: new Date().getFullYear(),
        month: 1,
        type: item.type,
        amount: totalAmount,
      };
    });

    return res(ctx.json({ success: true, data: result }));
  }),

  http.get("/dashboard/category-breakdown", async (req, res, ctx) => {
    const url = new URL(req.url as string, "http://localhost");
    const type = url.searchParams.get("type") as string | null || "income";

    const authHeader = req.headers.get("authorization") || "";
    const userToken = authHeader.replace("Bearer ", "");
    const userId = userToken.replace("mock-jwt-token-", "");

    const user = mockUsers.find((u) => u.id === userId);
    if (!user) {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message: "Not authorized",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }

    const userRecords = allRecords.filter(
      (r) => r.createdBy === userId && r.type === type,
    );

    const categoryBreakdown = userRecords
      .reduce(
        (acc, r) => {
          acc[r.category] = (acc[r.category] || 0) + r.amount;
          return acc;
        },
        {} as Record<string, number>,
      );

    const result = Object.entries(categoryBreakdown).map(
      ([category, amount]) => ({
        type: type as "income" | "expense" | "transfer",
        category,
        amount,
      })
    );

    return res(ctx.json({ success: true, data: result }));
  }),

  // Users handlers (admin only)
  http.get("/users", async (req, res, ctx) => {
    const authHeader = req.headers.get("authorization") || "";
    const userToken = authHeader.replace("Bearer ", "");
    const userId = userToken.replace("mock-jwt-token-", "");

    const user = mockUsers.find((u) => u.id === userId);
    if (!user || user.role !== "admin") {
      return res(
        ctx.status(403),
        ctx.json({
          success: false,
          message: "Forbidden: Admin only",
          statusCode: 403,
          timestamp: new Date().toISOString(),
        })
      );
    }

    return res(ctx.json({ success: true, data: mockUsers }));
  }),

  http.get("/users/:id", async (req, res, ctx) => {
    const { id } = req.params as { id: string };
    const authHeader = req.headers.get("authorization") || "";
    const userToken = authHeader.replace("Bearer ", "");
    const userId = userToken.replace("mock-jwt-token-", "");

    const user = mockUsers.find((u) => u.id === userId);
    if (!user) {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message: "Not authorized",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }

    // Role enforcement: regular users can see their own profile, admins can see anyone's
    if (user.role !== "admin" && user.id !== id) {
      return res(
        ctx.status(403),
        ctx.json({
          success: false,
          message: "Forbidden: Insufficient permissions",
          statusCode: 403,
          timestamp: new Date().toISOString(),
        })
      );
    }

    const targetUser = mockUsers.find((u) => u.id === id);
    if (!targetUser) {
      return res(
        ctx.status(404),
        ctx.json({
          success: false,
          message: "User not found",
          statusCode: 404,
          timestamp: new Date().toISOString(),
        })
      );
    }

    return res(ctx.json({ success: true, data: targetUser }));
  }),

  http.put("/users/:id/role", async (req, res, ctx) => {
    const { id } = req.params as { id: string };
    const body = (await req.json()) as { role: string };
    const { role } = body;

    const authHeader = req.headers.get("authorization") || "";
    const userToken = authHeader.replace("Bearer ", "");
    const userId = userToken.replace("mock-jwt-token-", "");

    const user = mockUsers.find((u) => u.id === userId);
    if (!user || user.role !== "admin") {
      return res(
        ctx.status(403),
        ctx.json({
          success: false,
          message: "Forbidden: Admin only",
          statusCode: 403,
          timestamp: new Date().toISOString(),
        })
      );
    }

    const targetUser = mockUsers.find((u) => u.id === id);
    if (!targetUser) {
      return res(
        ctx.status(404),
        ctx.json({
          success: false,
          message: "User not found",
          statusCode: 404,
          timestamp: new Date().toISOString(),
        })
      );
    }

    targetUser.role = role as "admin" | "analyst" | "viewer";
    targetUser.updatedAt = new Date().toISOString();

    return res(
      ctx.json({
        success: true,
        data: targetUser,
      })
    );
  }),

  http.patch("/users/:id/deactivate", async (req, res, ctx) => {
    const { id } = req.params as { id: string };

    const authHeader = req.headers.get("authorization") || "";
    const userToken = authHeader.replace("Bearer ", "");
    const userId = userToken.replace("mock-jwt-token-", "");

    const user = mockUsers.find((u) => u.id === userId);
    if (!user || user.role !== "admin") {
      return res(
        ctx.status(403),
        ctx.json({
          success: false,
          message: "Forbidden: Admin only",
          statusCode: 403,
          timestamp: new Date().toISOString(),
        })
      );
    }

    const targetUser = mockUsers.find((u) => u.id === id);
    if (!targetUser) {
      return res(
        ctx.status(404),
        ctx.json({
          success: false,
          message: "User not found",
          statusCode: 404,
          timestamp: new Date().toISOString(),
        })
      );
    }

    targetUser.isActive = false;
    targetUser.updatedAt = new Date().toISOString();

    return res(
      ctx.json({
        success: true,
        data: targetUser,
      })
    );
  }),

  http.delete("/users/:id", async (req, res, ctx) => {
    const { id } = req.params as { id: string };

    const authHeader = req.headers.get("authorization") || "";
    const userToken = authHeader.replace("Bearer ", "");
    const userId = userToken.replace("mock-jwt-token-", "");

    const user = mockUsers.find((u) => u.id === userId);
    if (!user || user.role !== "admin") {
      return res(
        ctx.status(403),
        ctx.json({
          success: false,
          message: "Forbidden: Admin only",
          statusCode: 403,
          timestamp: new Date().toISOString(),
        })
      );
    }

    const targetUser = mockUsers.find((u) => u.id === id);
    if (!targetUser) {
      return res(
        ctx.status(404),
        ctx.json({
          success: false,
          message: "User not found",
          statusCode: 404,
          timestamp: new Date().toISOString(),
        })
      );
    }

    const index = mockUsers.findIndex((u) => u.id === id);
    if (index !== -1) {
      mockUsers.splice(index, 1);
    }

    allRecords.filter((r) => r.createdBy !== id);

    return res(
      ctx.json({
        success: true,
        message: "User deleted successfully",
      })
    );
  }),

  // Role switch demo handler
  // --- mTLS mock mode handlers ---
  // These simulate certificate scenarios for development/demo purposes.
  // The browser must still reach the mTLS hostname directly; these handlers
  // only affect the API responses seen by the frontend.
  http.get("/health", async (req, res, ctx) => {
    const mode = getMockMTLSMode(req);
    if (mode === "cert-missing") {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message: "Missing client certificate. mTLS required for this endpoint.",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }
    if (mode === "cert-revoked") {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message: "Certificate has been revoked.",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }
    // mode === "ok": normal health check response
    return res(
      ctx.json({
        success: true,
        message: " healthy",
        timestamp: new Date().toISOString(),
      })
    );
  }),

  http.get("/api/*", async (req, res, ctx) => {
    const mode = getMockMTLSMode(req);
    // For any API route, if mTLS mode is cert-missing or cert-revoked,
    // return a 401 suggesting a TLS client-certificate failure.
    // This simulates the browser not presenting a valid client certificate.
    if (mode === "cert-missing" || mode === "cert-revoked") {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message:
            mode === "cert-missing"
              ? "Missing client certificate. mTLS required for this endpoint."
              : "Certificate has been revoked. Access denied.",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }
    // mode === "ok": continue to normal handler
  }),

  http.post("/demo/switch-role", async (req, res, ctx) => {
    const body = (await req.json()) as { role: string };
    const { role } = body;

    const authHeader = req.headers.get("authorization") || "";
    const userToken = authHeader.replace("Bearer ", "");
    const userId = userToken.replace("mock-jwt-token-", "");

    const user = mockUsers.find((u) => u.id === userId);
    if (!user) {
      return res(
        ctx.status(401),
        ctx.json({
          success: false,
          message: "Not authorized",
          statusCode: 401,
          timestamp: new Date().toISOString(),
        })
      );
    }

    user.role = role as "admin" | "analyst" | "viewer";
    user.updatedAt = new Date().toISOString();

    return res(
      ctx.json({
        success: true,
        message: "Role switched successfully",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          isActive: user.isActive,
        },
      })
    );
  }),
];