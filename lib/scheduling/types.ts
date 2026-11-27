export type Slot = { start: string; end: string };

export type Window = {
  weekday: number;
  opensAt: string;
  closesAt: string;
};

export type Busy = {
  start: Date;
  end: Date;
};

export type RuleSettings = {
  timezone: string;
  slotGridMinutes: number;
  minLeadMinutes: number;
  horizonDays: number;
};

export type AvailabilityInput = {
  windows: Window[];
  busy: Busy[];
  serviceDurationMin: number;
  date: string;
  now: Date;
  settings: RuleSettings;
};
