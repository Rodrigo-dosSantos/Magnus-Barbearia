import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["OWNER", "BARBER"]);

export const appointmentStatusEnum = pgEnum("appointment_status", [
  "PENDING",
  "CONFIRMED",
  "CANCELED",
  "COMPLETED",
  "NO_SHOW",
  "EXPIRED",
]);

export const bookingSourceEnum = pgEnum("booking_source", ["PUBLIC", "ADMIN"]);

export const serviceKindEnum = pgEnum("service_kind", [
  "INDIVIDUAL",
  "COMBO",
]);

export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "ACTIVE",
  "ENDED",
  "CANCELED",
]);

export const barbers = pgTable("barbers", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  whatsappE164: text("whatsapp_e164").notNull(),
  bio: text("bio"),
  photoUrl: text("photo_url"),
  active: boolean("active").notNull().default(true),
  displayOrder: integer("display_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull(),
  barberId: uuid("barber_id")
    .unique()
    .references(() => barbers.id, { onDelete: "set null" }),
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const services = pgTable("services", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  priceCents: integer("price_cents").notNull(),
  durationMin: integer("duration_min").notNull(),
  kind: serviceKindEnum("kind").notNull().default("INDIVIDUAL"),
  planUsageCost: integer("plan_usage_cost").notNull().default(1),
  active: boolean("active").notNull().default(true),
  displayOrder: integer("display_order").notNull().default(0),
});

export const plans = pgTable("plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  priceCents: integer("price_cents").notNull(),
  quota: integer("quota").notNull().default(4),
  cycleDays: integer("cycle_days").notNull().default(30),
  active: boolean("active").notNull().default(true),
});

export const planServices = pgTable(
  "plan_services",
  {
    planId: uuid("plan_id")
      .notNull()
      .references(() => plans.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.planId, table.serviceId] })],
);

export const clients = pgTable("clients", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  phoneE164: text("phone_e164").notNull().unique(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "restrict" }),
  planId: uuid("plan_id")
    .notNull()
    .references(() => plans.id, { onDelete: "restrict" }),
  cycleStart: timestamp("cycle_start", { withTimezone: true }).notNull(),
  cycleEnd: timestamp("cycle_end", { withTimezone: true }).notNull(),
  quotaTotal: integer("quota_total").notNull(),
  usedCount: integer("used_count").notNull().default(0),
  status: subscriptionStatusEnum("status").notNull().default("ACTIVE"),
  renewedFromId: uuid("renewed_from_id").references(
    (): AnyPgColumn => subscriptions.id,
    { onDelete: "set null" },
  ),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const appointments = pgTable(
  "appointments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "restrict" }),
    barberId: uuid("barber_id")
      .notNull()
      .references(() => barbers.id, { onDelete: "restrict" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "restrict" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: appointmentStatusEnum("status").notNull().default("PENDING"),
    source: bookingSourceEnum("source").notNull().default("PUBLIC"),
    subscriptionId: uuid("subscription_id").references(
      () => subscriptions.id,
      { onDelete: "set null" },
    ),
    coveredByPlan: boolean("covered_by_plan").notNull().default(false),
    planConsumedAt: timestamp("plan_consumed_at", { withTimezone: true }),
    planUsageCost: integer("plan_usage_cost").notNull().default(1),
    token: text("token").notNull().unique(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    canceledAt: timestamp("canceled_at", { withTimezone: true }),
    canceledBy: uuid("canceled_by").references(() => users.id, {
      onDelete: "set null",
    }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
  },
  (table) => [
    index("appointments_barber_starts_idx").on(
      table.barberId,
      table.startsAt,
    ),
    index("appointments_status_expires_idx").on(
      table.status,
      table.expiresAt,
    ),
    index("appointments_client_idx").on(table.clientId),
  ],
);

export const timeBlocks = pgTable(
  "time_blocks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    barberId: uuid("barber_id")
      .notNull()
      .references(() => barbers.id, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    reason: text("reason").notNull(),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("time_blocks_barber_starts_idx").on(table.barberId, table.startsAt),
  ],
);

export const businessHours = pgTable("business_hours", {
  id: uuid("id").primaryKey().defaultRandom(),
  weekday: integer("weekday").notNull(),
  opensAt: time("opens_at").notNull(),
  closesAt: time("closes_at").notNull(),
  active: boolean("active").notNull().default(true),
});

export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  timezone: text("timezone").notNull().default("America/Sao_Paulo"),
  horizonDays: integer("horizon_days").notNull().default(30),
  minLeadMinutes: integer("min_lead_minutes").notNull().default(60),
  slotGridMinutes: integer("slot_grid_minutes").notNull().default(30),
  pendingExpiryHours: integer("pending_expiry_hours").notNull().default(24),
  shopWhatsappE164: text("shop_whatsapp_e164")
    .notNull()
    .default("+5554991571521"),
  instagramUrl: text("instagram_url")
    .notNull()
    .default("https://www.instagram.com/magnus._barbearia/"),
  addressLine: text("address_line")
    .notNull()
    .default("Rua do Canto, 251 — Cidade Nova, Caxias do Sul-RS"),
  mapsUrl: text("maps_url").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(0),
});

export type Role = (typeof roleEnum.enumValues)[number];
export type AppointmentStatus =
  (typeof appointmentStatusEnum.enumValues)[number];
export type BookingSource = (typeof bookingSourceEnum.enumValues)[number];
export type ServiceKind = (typeof serviceKindEnum.enumValues)[number];
export type SubscriptionStatus =
  (typeof subscriptionStatusEnum.enumValues)[number];
